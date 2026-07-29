const GIS_SCRIPT = "https://accounts.google.com/gsi/client";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

let scriptPromise: Promise<void> | undefined;
let cachedToken: string | null = null;
let tokenExpiresAt = 0;

function getClientId(): string {
  return import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";
}

export function isGoogleConfigured(): boolean {
  return getClientId().length > 0;
}

function loadGoogleScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Not in browser"));
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${GIS_SCRIPT}"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("Failed to load Google Identity Services")));
        return;
      }
      const script = document.createElement("script");
      script.src = GIS_SCRIPT;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load Google Identity Services"));
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

function formatOAuthError(error: string, errorDescription?: string): string {
  const combined = `${error} ${errorDescription ?? ""}`.toLowerCase();
  if (combined.includes("access_denied") || combined.includes("verification")) {
    return "Google blocked sign-in: add your Gmail as a Test user in Google Cloud Console (see Settings help below).";
  }
  return errorDescription || error;
}

function requestToken(prompt: "" | "consent" | "select_account"): Promise<string> {
  const clientId = getClientId();
  if (!clientId) return Promise.reject(new Error("Google Client ID is not configured"));

  return loadGoogleScript().then(
    () =>
      new Promise<string>((resolve, reject) => {
        const client = window.google!.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: DRIVE_SCOPE,
          callback: (response) => {
            if (response.error) {
              reject(new Error(formatOAuthError(response.error, response.error_description)));
              return;
            }
            cachedToken = response.access_token;
            tokenExpiresAt = Date.now() + (response.expires_in ?? 3600) * 1000 - 60_000;
            resolve(response.access_token);
          },
        });
        client.requestAccessToken({ prompt });
      }),
  );
}

export async function getAccessToken(options?: { interactive?: boolean }): Promise<string | null> {
  if (!isGoogleConfigured()) return null;

  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  try {
    return await requestToken(options?.interactive ? "consent" : "");
  } catch {
    if (!options?.interactive) return null;
    return requestToken("consent");
  }
}

export async function signInWithGoogle(): Promise<string> {
  const token = await getAccessToken({ interactive: true });
  if (!token) throw new Error("Could not sign in with Google");
  return token;
}

export function signOutGoogle() {
  if (cachedToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(cachedToken, () => {});
  }
  cachedToken = null;
  tokenExpiresAt = 0;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token: string;
              expires_in?: number;
              error?: string;
              error_description?: string;
            }) => void;
          }) => { requestAccessToken: (options?: { prompt?: string }) => void };
          revoke: (token: string, callback: () => void) => void;
        };
      };
    };
  }
}
