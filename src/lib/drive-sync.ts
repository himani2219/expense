import { getAccessToken } from "./drive-auth";
import {
  getStoredFileId,
  getStoredModifiedTime,
  normalizePersisted,
  setStoredFileId,
  setStoredModifiedTime,
  type PersistedData,
} from "./persisted";

export const BUDGET_FILE_NAME = "budget-bestie.json";

export type DriveLoadResult = {
  data: PersistedData;
  fileId: string;
  modifiedTime: string;
};

export type SyncStatus = "idle" | "loading" | "syncing" | "synced" | "offline" | "error" | "conflict";

async function driveFetch(path: string, token: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`https://www.googleapis.com/drive/v3${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Drive API error (${response.status}): ${body || response.statusText}`);
  }
  return response;
}

async function findBudgetFile(token: string): Promise<{ id: string; modifiedTime: string } | null> {
  const storedId = getStoredFileId();
  if (storedId) {
    try {
      const meta = await driveFetch(
        `/files/${storedId}?fields=id,modifiedTime,name,trashed`,
        token,
      );
      const file = (await meta.json()) as { id: string; modifiedTime: string; trashed?: boolean };
      if (!file.trashed) return { id: file.id, modifiedTime: file.modifiedTime };
    } catch {
      // Stored id invalid — search again.
    }
  }

  const query = encodeURIComponent(`name='${BUDGET_FILE_NAME}' and trashed=false`);
  const list = await driveFetch(`/files?q=${query}&fields=files(id,modifiedTime)&spaces=drive`, token);
  const result = (await list.json()) as { files: Array<{ id: string; modifiedTime: string }> };
  const file = result.files[0];
  return file ? { id: file.id, modifiedTime: file.modifiedTime } : null;
}

export async function loadFromDrive(interactive = false): Promise<DriveLoadResult | null> {
  const token = await getAccessToken({ interactive });
  if (!token) return null;

  const file = await findBudgetFile(token);
  if (!file) return null;

  const content = await driveFetch(`/files/${file.id}?alt=media`, token);
  const text = await content.text();
  const parsed = JSON.parse(text) as Partial<PersistedData>;
  const data = normalizePersisted(parsed);

  setStoredFileId(file.id);
  setStoredModifiedTime(file.modifiedTime);

  return { data, fileId: file.id, modifiedTime: file.modifiedTime };
}

export async function saveToDrive(
  payload: PersistedData,
  knownModifiedTime: string | null,
): Promise<{ modifiedTime: string; conflict: boolean }> {
  const token = await getAccessToken({ interactive: false });
  if (!token) throw new Error("Not signed in to Google");

  const body = JSON.stringify(payload);
  let file = await findBudgetFile(token);

  if (file && knownModifiedTime && file.modifiedTime !== knownModifiedTime) {
    return { modifiedTime: file.modifiedTime, conflict: true };
  }

  if (file) {
    const response = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${file.id}?uploadType=media`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body,
      },
    );
    if (!response.ok) {
      const err = await response.text().catch(() => "");
      throw new Error(`Drive upload failed (${response.status}): ${err}`);
    }
    const updated = (await response.json()) as { id: string; modifiedTime: string };
    setStoredFileId(updated.id);
    setStoredModifiedTime(updated.modifiedTime);
    return { modifiedTime: updated.modifiedTime, conflict: false };
  }

  const boundary = "budget_bestie_boundary";
  const metadata = JSON.stringify({ name: BUDGET_FILE_NAME, mimeType: "application/json" });
  const multipart = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    body,
    `--${boundary}--`,
  ].join("\r\n");

  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipart,
    },
  );
  if (!response.ok) {
    const err = await response.text().catch(() => "");
    throw new Error(`Drive create failed (${response.status}): ${err}`);
  }
  const created = (await response.json()) as { id: string; modifiedTime: string };
  setStoredFileId(created.id);
  setStoredModifiedTime(created.modifiedTime);
  return { modifiedTime: created.modifiedTime, conflict: false };
}

export function getKnownModifiedTime(): string | null {
  return getStoredModifiedTime();
}
