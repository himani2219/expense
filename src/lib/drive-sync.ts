import { getAccessToken } from "./drive-auth";
import {
  DRIVE_FOLDER_NAME,
  LEGACY_FILE_NAME,
  SHARED_FILE_NAME,
  mergeDriveData,
  monthFileName,
  parseMonthFileName,
  splitPersistedData,
  type MonthFileData,
  type SharedFileData,
} from "./drive-data";
import {
  getDriveFileRegistry,
  getStoredFolderId,
  getStoredSyncRevision,
  normalizePersisted,
  setDriveFileRegistry,
  setStoredDriveUrl,
  setStoredFolderId,
  setStoredSyncRevision,
  type DriveFileRegistry,
  type PersistedData,
} from "./persisted";

export { DRIVE_FOLDER_NAME, SHARED_FILE_NAME, monthFileName } from "./drive-data";

export type DriveLoadResult = {
  data: PersistedData;
  modifiedTime: string;
  webViewLink: string;
  monthFileCount: number;
};

export type DriveSaveResult = {
  modifiedTime: string;
  webViewLink: string;
  fileCount: number;
};

export type SyncStatus = "idle" | "loading" | "syncing" | "synced" | "offline" | "error" | "conflict";

type DriveFileMeta = {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink?: string;
  trashed?: boolean;
};

function driveFolderUrl(folderId: string) {
  return `https://drive.google.com/drive/folders/${folderId}`;
}

function driveFileUrl(fileId: string, webViewLink?: string) {
  return webViewLink ?? `https://drive.google.com/file/d/${fileId}/view`;
}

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

async function getToken(): Promise<string> {
  let token = await getAccessToken({ interactive: false });
  if (!token) token = await getAccessToken({ interactive: true });
  if (!token) throw new Error("Not signed in to Google — please sign in again from Settings");
  return token;
}

async function findOrCreateFolder(token: string): Promise<string> {
  const stored = getStoredFolderId();
  if (stored) {
    try {
      const meta = await driveFetch(`/files/${stored}?fields=id,trashed`, token);
      const folder = (await meta.json()) as { id: string; trashed?: boolean };
      if (!folder.trashed) return folder.id;
    } catch {
      // Search again.
    }
  }

  const query = encodeURIComponent(
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  );
  const list = await driveFetch(`/files?q=${query}&fields=files(id)&spaces=drive`, token);
  const result = (await list.json()) as { files: Array<{ id: string }> };
  if (result.files[0]) {
    setStoredFolderId(result.files[0].id);
    return result.files[0].id;
  }

  const create = await driveFetch("/files", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
    }),
  });
  const folder = (await create.json()) as { id: string };
  setStoredFolderId(folder.id);
  setStoredDriveUrl(driveFolderUrl(folder.id));
  return folder.id;
}

async function listFolderFiles(token: string, folderId: string): Promise<DriveFileMeta[]> {
  const query = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const list = await driveFetch(
    `/files?q=${query}&fields=files(id,name,modifiedTime,webViewLink)&spaces=drive&pageSize=200`,
    token,
  );
  const result = (await list.json()) as { files: DriveFileMeta[] };
  return result.files ?? [];
}

async function readFileJson<T>(token: string, fileId: string): Promise<T> {
  const content = await driveFetch(`/files/${fileId}?alt=media`, token);
  return JSON.parse(await content.text()) as T;
}

async function upsertJsonFile(
  token: string,
  folderId: string,
  fileName: string,
  payload: unknown,
  registry: DriveFileRegistry,
): Promise<DriveFileMeta> {
  const body = JSON.stringify(payload);
  const fields = "id,name,modifiedTime,webViewLink";
  const existing = registry[fileName];

  if (existing?.id) {
    try {
      const response = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${existing.id}?uploadType=media&fields=${fields}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body,
        },
      );
      if (response.ok) {
        return (await response.json()) as DriveFileMeta;
      }
    } catch {
      // Fall through to search/create.
    }
  }

  const folderFiles = await listFolderFiles(token, folderId);
  const found = folderFiles.find((f) => f.name === fileName);
  if (found) {
    const response = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${found.id}?uploadType=media&fields=${fields}`,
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
      throw new Error(`Drive upload failed for ${fileName} (${response.status}): ${err}`);
    }
    return (await response.json()) as DriveFileMeta;
  }

  const boundary = "budget_bestie_boundary";
  const metadata = JSON.stringify({
    name: fileName,
    mimeType: "application/json",
    parents: [folderId],
  });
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
    `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${fields}`,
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
    throw new Error(`Drive create failed for ${fileName} (${response.status}): ${err}`);
  }
  return (await response.json()) as DriveFileMeta;
}

export async function loadFromDrive(interactive = false): Promise<DriveLoadResult | null> {
  const token = await getAccessToken({ interactive });
  if (!token) return null;

  const folderId = await findOrCreateFolder(token);
  const files = await listFolderFiles(token, folderId);
  const registry: DriveFileRegistry = {};
  for (const f of files) {
    registry[f.name] = { id: f.id, modifiedTime: f.modifiedTime };
  }

  const legacy = files.find((f) => f.name === LEGACY_FILE_NAME);
  const sharedFile = files.find((f) => f.name === SHARED_FILE_NAME);

  if (!sharedFile && legacy) {
    const parsed = await readFileJson<Partial<PersistedData>>(token, legacy.id);
    const data = normalizePersisted(parsed);
    setDriveFileRegistry(registry);
    setStoredSyncRevision(legacy.modifiedTime);
    setStoredDriveUrl(driveFolderUrl(folderId));
    return {
      data,
      modifiedTime: legacy.modifiedTime,
      webViewLink: driveFolderUrl(folderId),
      monthFileCount: 0,
    };
  }

  if (!sharedFile) {
    setDriveFileRegistry(registry);
    return null;
  }

  const shared = await readFileJson<SharedFileData>(token, sharedFile.id);
  const monthFiles: MonthFileData[] = [];

  for (const f of files) {
    const month = parseMonthFileName(f.name);
    if (!month) continue;
    const monthData = await readFileJson<MonthFileData>(token, f.id);
    monthFiles.push(monthData);
  }

  const data = mergeDriveData(shared, monthFiles);
  setDriveFileRegistry(registry);
  setStoredSyncRevision(sharedFile.modifiedTime);
  setStoredDriveUrl(driveFolderUrl(folderId));

  return {
    data,
    modifiedTime: sharedFile.modifiedTime,
    webViewLink: driveFolderUrl(folderId),
    monthFileCount: monthFiles.length,
  };
}

export async function saveToDrive(payload: PersistedData): Promise<DriveSaveResult> {
  const token = await getToken();
  const folderId = await findOrCreateFolder(token);
  const { shared, months } = splitPersistedData(payload);
  const registry = { ...getDriveFileRegistry() };

  const sharedMeta = await upsertJsonFile(token, folderId, SHARED_FILE_NAME, shared, registry);
  registry[SHARED_FILE_NAME] = { id: sharedMeta.id, modifiedTime: sharedMeta.modifiedTime };

  const monthEntries = Object.entries(months);
  await Promise.all(
    monthEntries.map(async ([month, monthData]) => {
      const name = monthFileName(month);
      const meta = await upsertJsonFile(token, folderId, name, monthData, registry);
      registry[name] = { id: meta.id, modifiedTime: meta.modifiedTime };
    }),
  );

  setDriveFileRegistry(registry);
  const folderUrl = driveFolderUrl(folderId);
  setStoredDriveUrl(folderUrl);
  setStoredSyncRevision(sharedMeta.modifiedTime);

  return {
    modifiedTime: sharedMeta.modifiedTime,
    webViewLink: folderUrl,
    fileCount: 1 + monthEntries.length,
  };
}

export function getKnownModifiedTime(): string | null {
  return getStoredSyncRevision();
}

export function getDriveFolderUrl(): string | null {
  return getStoredDriveUrl();
}
