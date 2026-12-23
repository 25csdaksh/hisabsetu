const API_URL = import.meta.env.VITE_API_URL ?? "/api";
const API_V1 = `${API_URL.replace(/\/$/, "")}/v1`;

let inMemoryAccessToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;
let refreshPromise: Promise<boolean> | null = null;

const getCache = new Map<string, { data: unknown; expiresAt: number }>();
const GET_CACHE_TTL_MS = 30 * 1000;

export function clearApiCache() {
  getCache.clear();
}

export function setAccessToken(token: string | null) {
  if (token !== inMemoryAccessToken) {
    getCache.clear();
  }
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setOnUnauthorized(cb: (() => void) | null) {
  onUnauthorizedCallback = cb;
}

export async function tryRefreshToken(): Promise<boolean> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_V1}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return false;
      const json = (await res.json()) as { success: boolean; data?: { accessToken: string } };
      if (json.success && json.data?.accessToken) {
        inMemoryAccessToken = json.data.accessToken;
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (inMemoryAccessToken) {
    headers.set("Authorization", `Bearer ${inMemoryAccessToken}`);
  }

  const method = (options.method ?? "GET").toUpperCase();
  if (method !== "GET") {
    getCache.clear();
  } else if (inMemoryAccessToken) {
    const cached = getCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
  }

  let res: Response;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  try {
    res = await fetch(`${API_V1}${path}`, {
      ...options,
      headers,
      credentials: "include",
      signal: options.signal ?? controller.signal,
    });
  } catch {
    throw new Error("Unable to reach HisabSetu API server. Please ensure the backend is running.");
  } finally {
    clearTimeout(timeoutId);
  }

  if (res.status === 401 && retryOnAuth && !path.startsWith("/auth/")) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return apiRequest<T>(path, options, false);
    }
    inMemoryAccessToken = null;
    onUnauthorizedCallback?.();
  }

  const json = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: {
      code?: string;
      message?: string;
      details?: Record<string, string[] | undefined>;
    };
  };

  if (!res.ok || !json.success) {
    const detailMsg = json.error?.details
      ? Object.values(json.error.details).flat().find(Boolean)
      : undefined;
    throw new Error(detailMsg ?? json.error?.message ?? `Request failed (${res.status})`);
  }

  if (method === "GET" && inMemoryAccessToken && !path.startsWith("/auth/")) {
    getCache.set(path, { data: json.data, expiresAt: Date.now() + GET_CACHE_TTL_MS });
  }

  return json.data as T;
}

export function formatPaise(paise: number, currency = "INR"): string {
  const symbol = currency === "INR" ? "₹" : `${currency} `;
  return `${symbol}${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
