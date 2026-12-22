const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/api";
const API_V1 = `${API_URL.replace(/\/$/, "")}/v1`;

let accessToken: string | null = null;

export function setMobileAccessToken(token: string | null) {
  accessToken = token;
}

export async function mobileApiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (!headers["Content-Type"] && options.body) {
    headers["Content-Type"] = "application/json";
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_V1}${path}`, { ...options, headers });
  const json = (await res.json()) as {
    success: boolean;
    data?: T;
    error?: { message: string };
  };

  if (!res.ok || !json.success) {
    throw new Error(json.error?.message ?? "Request failed");
  }

  return json.data as T;
}

export function formatPaise(paise: number): string {
  return `₹${(paise / 100).toFixed(2)}`;
}
