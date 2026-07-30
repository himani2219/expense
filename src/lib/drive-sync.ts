import { getAccessToken } from "./drive-auth";
import {
  DRIVE_FOLDER_NAME,
  EXTRAS_FILE_NAME,
  LEGACY_FILE_NAME,
  SHARED_FILE_NAME,
  applyExtrasToState,
  defaultSharedFileData,
  extrasFromState,
  isPersistedEmpty,
  mergeDriveData,
  mergePersistedData,
  mergeSharedSections,
  monthFileName,
  normalizeSharedFileData,
  parseMonthFileName,
  splitPersistedData,
  type ExtrasFileData,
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
  status: "loaded";
  data: PersistedData;
  modifiedTime: string;
  webViewLink: string;
  monthFileCount: number;
};

export type DriveLoadEmpty = {
  status: "empty";
  webViewLink: string;
};

export type DriveLoadNoAuth = {
  status: "no_auth";
};

export type DriveLoadOutcome = DriveLoadResult | DriveLoadEmpty | DriveLoadNoAuth;

export type DriveSaveResult = {
  modifiedTime: string;
  webViewLink: string;
  fileCount: number;
  folderName: string;
  data: PersistedData;
};

export type SyncStatus = "idle" | "loading" | "syncing" | "synced" | "offline" | "error" | "conflict";

type DriveFileMeta = {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink?: string;
  trashed?: boolean;
  parents?: string[];
};

const FIELDS = "id,name,modifiedTime,webViewLink,parents";

function driveFolderUrl(folderId: string) {
  return `https://drive.google.com/drive/folders/${folderId}`;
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

async function getToken(interactive = true): Promise<string> {
  let token = await getAccessToken({ interactive: false });
  if (!token && interactive) token = await getAccessToken({ interactive: true });
  if (!token) throw new Error("Not signed in to Google — open Settings and tap Sign in with Google");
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
    setStoredDriveUrl(driveFolderUrl(result.files[0].id));
    return result.files[0].id;
  }

  const create = await driveFetch("/files", token, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
      parents: ["root"],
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
    `/files?q=${query}&fields=files(${FIELDS})&spaces=drive&pageSize=200`,
    token,
  );
  const result = (await list.json()) as { files: DriveFileMeta[] };
  return result.files ?? [];
}

async function findFileByName(token: string, fileName: string): Promise<DriveFileMeta | null> {
  const query = encodeURIComponent(`name='${fileName}' and trashed=false`);
  const list = await driveFetch(`/files?q=${query}&fields=files(${FIELDS})&spaces=drive&pageSize=10`, token);
  const result = (await list.json()) as { files: DriveFileMeta[] };
  return result.files.find((f) => f.name === fileName) ?? null;
}

async function moveFileToFolder(token: string, fileId: string, folderId: string, parents?: string[]) {
  const currentParents = parents?.filter((p) => p !== folderId) ?? [];
  if (currentParents.length === 0) return;

  const removeParents = currentParents.join(",");
  await driveFetch(
    `/files/${fileId}?addParents=${folderId}&removeParents=${removeParents}&fields=id`,
    token,
    { method: "PATCH" },
  );
}

async function readFileJson<T>(token: string, fileId: string): Promise<T> {
  const content = await driveFetch(`/files/${fileId}?alt=media`, token);
  return JSON.parse(await content.text()) as T;
}

async function patchFileContent(
  token: string,
  fileId: string,
  body: string,
  mimeType: string,
): Promise<DriveFileMeta> {
  const response = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media&fields=${FIELDS}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": mimeType,
      },
      body,
    },
  );
  if (!response.ok) {
    const err = await response.text().catch(() => "");
    throw new Error(`Drive upload failed (${response.status}): ${err}`);
  }
  return (await response.json()) as DriveFileMeta;
}

async function createFileInFolder(
  token: string,
  folderId: string,
  fileName: string,
  body: string,
  mimeType: string,
): Promise<DriveFileMeta> {
  const boundary = "budget_bestie_boundary";
  const metadata = JSON.stringify({
    name: fileName,
    mimeType,
    parents: [folderId],
  });
  const multipart = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    `Content-Type: ${mimeType}`,
    "",
    body,
    `--${boundary}--`,
  ].join("\r\n");

  const response = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${FIELDS}`,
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

async function upsertFile(
  token: string,
  folderId: string,
  fileName: string,
  body: string,
  mimeType: string,
  folderFiles?: DriveFileMeta[],
): Promise<DriveFileMeta> {
  const files = folderFiles ?? (await listFolderFiles(token, folderId));
  let file = files.find((f) => f.name === fileName) ?? null;

  if (!file) {
    const orphan = await findFileByName(token, fileName);
    if (orphan) {
      if (!orphan.parents?.includes(folderId)) {
        await moveFileToFolder(token, orphan.id, folderId, orphan.parents);
      }
      file = orphan;
    }
  }

  if (file) {
    return patchFileContent(token, file.id, body, mimeType);
  }

  return createFileInFolder(token, folderId, fileName, body, mimeType);
}

async function loadLegacyBackup(token: string, files: DriveFileMeta[]): Promise<PersistedData | null> {
  const inFolder = files.find((f) => f.name === LEGACY_FILE_NAME);
  const legacyMeta = inFolder ?? (await findFileByName(token, LEGACY_FILE_NAME));
  if (!legacyMeta) return null;
  const parsed = await readFileJson<Partial<PersistedData>>(token, legacyMeta.id);
  return normalizePersisted(parsed);
}

/** Upload any export (CSV, JSON) into the Budget Bestie folder. */
export async function uploadExportToDrive(
  fileName: string,
  content: string,
  mimeType: string,
): Promise<{ folderUrl: string; fileUrl: string }> {
  const token = await getToken(true);
  const folderId = await findOrCreateFolder(token);
  const meta = await upsertFile(token, folderId, fileName, content, mimeType);
  const folderUrl = driveFolderUrl(folderId);
  setStoredDriveUrl(folderUrl);
  return {
    folderUrl,
    fileUrl: meta.webViewLink ?? `https://drive.google.com/file/d/${meta.id}/view`,
  };
}

async function readExtrasFile(token: string, files: DriveFileMeta[]): Promise<ExtrasFileData | null> {
  const inFolder = files.find((f) => f.name === EXTRAS_FILE_NAME);
  const meta = inFolder ?? (await findFileByName(token, EXTRAS_FILE_NAME));
  if (!meta) return null;
  const parsed = await readFileJson<Partial<ExtrasFileData>>(token, meta.id);
  return {
    wishlist: parsed.wishlist ?? [],
    goals: parsed.goals ?? [],
    subscriptions: parsed.subscriptions ?? [],
    achievements: parsed.achievements ?? [],
  };
}

async function readPersistedFromFiles(
  token: string,
  files: DriveFileMeta[],
): Promise<{ data: PersistedData; modifiedTime: string; monthFileCount: number } | null> {
  const legacy = files.find((f) => f.name === LEGACY_FILE_NAME);
  const sharedFile = files.find((f) => f.name === SHARED_FILE_NAME);
  const extrasFile = files.find((f) => f.name === EXTRAS_FILE_NAME);
  const monthFiles = await readMonthFiles(token, files);
  const legacyData = await loadLegacyBackup(token, files);
  const extrasData = await readExtrasFile(token, files);

  if (!sharedFile && legacy && monthFiles.length === 0) {
    if (!legacyData) return null;
    return { data: legacyData, modifiedTime: legacy.modifiedTime, monthFileCount: 0 };
  }

  if (!sharedFile && monthFiles.length === 0 && !extrasData) {
    if (!legacyData) return null;
    return { data: legacyData, modifiedTime: new Date().toISOString(), monthFileCount: 0 };
  }

  const shared = sharedFile
    ? normalizeSharedFileData(
        await readFileJson<Partial<SharedFileData>>(token, sharedFile.id),
        monthFiles.map((m) => m.month).sort().at(-1),
      )
    : defaultSharedFileData(monthFiles.map((m) => m.month).sort().at(-1));

  let data = mergeDriveData(shared, monthFiles);

  if (extrasData) {
    data = {
      ...data,
      state: applyExtrasToState(data.state, extrasData),
    };
  }

  if (legacyData) {
    data = mergeSharedSections(data, legacyData);
  }

  const monthMetas = files.filter((f) => parseMonthFileName(f.name));
  const latestMonthMeta = monthMetas.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime))[0];
  const modifiedTime =
    extrasFile?.modifiedTime ??
    sharedFile?.modifiedTime ??
    legacy?.modifiedTime ??
    latestMonthMeta?.modifiedTime ??
    new Date().toISOString();

  return { data, modifiedTime, monthFileCount: monthFiles.length };
}

function mergeForSave(remote: PersistedData, local: PersistedData): PersistedData {
  if (isPersistedEmpty(local)) return remote;
  if (isPersistedEmpty(remote)) return local;
  // Local (second arg) wins when the same item exists on both devices.
  return mergePersistedData(remote, local);
}

async function readMonthFiles(token: string, files: DriveFileMeta[]): Promise<MonthFileData[]> {
  const monthFiles: MonthFileData[] = [];
  for (const f of files) {
    const month = parseMonthFileName(f.name);
    if (!month) continue;
    const monthData = await readFileJson<MonthFileData>(token, f.id);
    monthFiles.push(monthData);
  }
  return monthFiles;
}

export async function loadFromDrive(interactive = false): Promise<DriveLoadOutcome> {
  const token = await getAccessToken({ interactive });
  if (!token) return { status: "no_auth" };

  const folderId = await findOrCreateFolder(token);
  const folderUrl = driveFolderUrl(folderId);
  let files = await listFolderFiles(token, folderId);

  for (const name of [SHARED_FILE_NAME, EXTRAS_FILE_NAME, LEGACY_FILE_NAME]) {
    const orphan = await findFileByName(token, name);
    if (orphan && !files.some((f) => f.id === orphan.id)) {
      await moveFileToFolder(token, orphan.id, folderId, orphan.parents);
    }
  }
  files = await listFolderFiles(token, folderId);

  const registry: DriveFileRegistry = {};
  for (const f of files) {
    registry[f.name] = { id: f.id, modifiedTime: f.modifiedTime };
  }

  const parsed = await readPersistedFromFiles(token, files);
  if (!parsed) {
    setDriveFileRegistry(registry);
    setStoredDriveUrl(folderUrl);
    return { status: "empty", webViewLink: folderUrl };
  }

  setDriveFileRegistry(registry);
  setStoredSyncRevision(parsed.modifiedTime);
  setStoredDriveUrl(folderUrl);

  return {
    status: "loaded",
    data: parsed.data,
    modifiedTime: parsed.modifiedTime,
    webViewLink: folderUrl,
    monthFileCount: parsed.monthFileCount,
  };
}

export async function saveToDrive(payload: PersistedData): Promise<DriveSaveResult> {
  const token = await getToken(true);
  const folderId = await findOrCreateFolder(token);
  const folderFiles = await listFolderFiles(token, folderId);

  const remote = await readPersistedFromFiles(token, folderFiles);
  const toSave = remote ? mergeForSave(remote.data, payload) : payload;
  const { shared, months } = splitPersistedData(toSave);
  const registry: DriveFileRegistry = {};

  const sharedMeta = await upsertFile(
    token,
    folderId,
    SHARED_FILE_NAME,
    JSON.stringify(shared),
    "application/json",
    folderFiles,
  );
  registry[SHARED_FILE_NAME] = { id: sharedMeta.id, modifiedTime: sharedMeta.modifiedTime };

  const legacyMeta = await upsertFile(
    token,
    folderId,
    LEGACY_FILE_NAME,
    JSON.stringify(toSave),
    "application/json",
    folderFiles,
  );
  registry[LEGACY_FILE_NAME] = { id: legacyMeta.id, modifiedTime: legacyMeta.modifiedTime };

  const extrasMeta = await upsertFile(
    token,
    folderId,
    EXTRAS_FILE_NAME,
    JSON.stringify(extrasFromState(toSave.state)),
    "application/json",
    folderFiles,
  );
  registry[EXTRAS_FILE_NAME] = { id: extrasMeta.id, modifiedTime: extrasMeta.modifiedTime };

  const monthEntries = Object.entries(months);
  for (const [month, monthData] of monthEntries) {
    const name = monthFileName(month);
    const meta = await upsertFile(token, folderId, name, JSON.stringify(monthData), "application/json", folderFiles);
    registry[name] = { id: meta.id, modifiedTime: meta.modifiedTime };
  }

  setDriveFileRegistry(registry);
  const folderUrl = driveFolderUrl(folderId);
  setStoredDriveUrl(folderUrl);
  setStoredSyncRevision(sharedMeta.modifiedTime);

  return {
    modifiedTime: sharedMeta.modifiedTime,
    webViewLink: folderUrl,
    fileCount: 3 + monthEntries.length,
    folderName: DRIVE_FOLDER_NAME,
    data: toSave,
  };
}

export function getKnownModifiedTime(): string | null {
  return getStoredSyncRevision();
}

export function getDriveFolderUrl(): string | null {
  return getStoredDriveUrl();
}

export function isSignedInToDrive(): boolean {
  return getStoredFolderId() !== null || getStoredSyncRevision() !== null;
}
