const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ms.accessToken');
}
export function setToken(t: string | null) {
  if (typeof window === 'undefined') return;
  if (t) localStorage.setItem('ms.accessToken', t); else localStorage.removeItem('ms.accessToken');
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json', ...(init.headers as any) };
  const token = getToken();
  if (token) headers['authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { ...init, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err: any = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status; err.code = data?.error; err.issues = data?.issues;
    throw err;
  }
  return data as T;
}

export const api = {
  get: <T,>(p: string) => req<T>(p),
  post: <T,>(p: string, body?: unknown) => req<T>(p, { method: 'POST', body: JSON.stringify(body) }),
  del:  <T,>(p: string) => req<T>(p, { method: 'DELETE' }),
  API
};

export async function login(email: string, password: string) {
  const r = await api.post<{ accessToken: string; refreshToken: string; user: any }>('/auth/login', { email, password });
  setToken(r.accessToken);
  return r;
}
export async function register(data: any) {
  const r = await api.post<{ accessToken: string; user: any }>('/auth/register', data);
  setToken(r.accessToken);
  return r;
}