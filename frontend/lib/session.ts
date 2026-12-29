import { api } from "@/lib/api";

export type User = { fullName: string; nickname: string | null; email: string; phone: string; avatarUrl: string | null; role: string };
type Tokens = { accessToken: string; refreshToken: string };

const KEY = "aunjai.session";
const read = (): Tokens | null => JSON.parse(localStorage.getItem(KEY) ?? "null");
const save = (t: Tokens) =>
  localStorage.setItem(KEY, JSON.stringify({ accessToken: t.accessToken, refreshToken: t.refreshToken }));
const json = (body: unknown, method = "POST") => ({ method, body: JSON.stringify(body) });

export async function login(email: string, password: string) {
  const res = await api<Tokens & { user: User }>("/auth/login", json({ email, password }));
  save(res);
  return res.user;
}

export const register = (body: { nickname: string; fullName: string; email: string; phone: string; password: string }) =>
  api("/auth/register", json(body));

let renewing: Promise<Tokens> | null = null;

/** One renewal at a time: requests that expire together share it, or the server would reject the second one. */
const renew = (refreshToken: string) =>
  (renewing ??= api<Tokens>("/auth/refresh", json({ refreshToken }))
    .then((next) => { save(next); return next; })
    .finally(() => { renewing = null; }));

/** Signed-in request. After a change it tells the sidebar to check its red dots again. */
export async function authed<T>(path: string, options?: RequestInit): Promise<T> {
  const result = await send<T>(path, options);
  if (options?.method && options.method !== "GET") window.dispatchEvent(new Event("data-changed"));
  return result;
}

/** If the request fails, renews the token once and tries again. */
async function send<T>(path: string, options?: RequestInit): Promise<T> {
  const tokens = read();
  if (!tokens) throw new Error("กรุณาเข้าสู่ระบบ");
  try {
    return await api<T>(path, options, tokens.accessToken);
  } catch (error) {
    // Only an expired access token is worth renewing.
    const expiry = JSON.parse(atob(tokens.accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp;
    if (expiry * 1000 > Date.now()) throw error;
    const next = await renew(tokens.refreshToken);
    return api<T>(path, options, next.accessToken);
  }
}

export const updateMe = (user: User) =>
  authed<User>("/auth/me", json({ fullName: user.fullName, phone: user.phone, avatarUrl: user.avatarUrl,
    // The server refuses a nickname change from the owner, so do not send one.
    nickname: user.role === "Owner" ? null : user.nickname }, "PUT"));

export async function logout() {
  const tokens = read();
  localStorage.removeItem(KEY);
  if (tokens) await api("/auth/logout", json({ refreshToken: tokens.refreshToken }), tokens.accessToken).catch(() => {});
}

export const homeFor = (role: string) => (role === "Technician" ? "/technician/jobs" : "/jobs");