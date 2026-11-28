import { API_ORIGIN, API_URL } from "./config";

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAuthToken = (t: string | null) => { authToken = t; };
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn; };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Can't reach the RiphahGo server. Check your internet / that the backend is running.", 0);
  }
  let json: any = null;
  try { json = await res.json(); } catch {}
  if (!res.ok || json?.success === false) {
    if (res.status === 401 && authToken && onUnauthorized) onUnauthorized();
    throw new ApiError(json?.message || `Request failed (${res.status})`, res.status);
  }
  return (json?.data ?? json) as T;
}

export const api = {
  get: <T,>(p: string) => request<T>("GET", p),
  post: <T,>(p: string, b?: unknown) => request<T>("POST", p, b ?? {}),
  put: <T,>(p: string, b?: unknown) => request<T>("PUT", p, b ?? {}),
  patch: <T,>(p: string, b?: unknown) => request<T>("PATCH", p, b ?? {}),
  del: <T,>(p: string) => request<T>("DELETE", p),
};

/** Turns "/uploads/x.jpg" into a full URL; leaves http(s) URLs untouched. */
export const imgUrl = (u?: string | null): string | null => {
  if (!u) return null;
  return u.startsWith("http") ? u : `${API_ORIGIN}${u}`;
};

export const qs = (o: Record<string, string | number | undefined | null>) => {
  const p = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return p.length ? `?${p.join("&")}` : "";
};
