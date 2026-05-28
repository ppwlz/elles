import { safeLS } from './utils';

const AUTH_KEY = "elles_auth";

const isNative = typeof window !== "undefined" && window.Capacitor?.isNativePlatform();
const API = isNative ? "http://192.168.31.27:3000" : "";

function apiUrl(path) { return API + path; }

export function getAuth() {
  try {
    const raw = safeLS.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function setAuth(data) {
  safeLS.setItem(AUTH_KEY, JSON.stringify(data));
}

export function clearAuth() {
  safeLS.removeItem(AUTH_KEY);
}

export function isAuthenticated() {
  const auth = getAuth();
  return !!(auth && auth.accessToken);
}

export async function apiFetch(path, options = {}) {
  const auth = getAuth();
  const headers = { ...options.headers };
  if (auth && auth.accessToken) {
    headers["Authorization"] = `Bearer ${auth.accessToken}`;
  }
  const res = await fetch(apiUrl(path), { ...options, headers });
  if (res.status === 401 && auth && auth.refreshToken) {
    try {
      const refreshRes = await fetch(apiUrl("/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: auth.refreshToken }),
      });
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        const newAuth = { ...auth, accessToken: refreshData.accessToken };
        setAuth(newAuth);
        headers["Authorization"] = `Bearer ${refreshData.accessToken}`;
        const retryRes = await fetch(apiUrl(path), { ...options, headers });
        return retryRes;
      }
    } catch {}
    clearAuth();
    window.location.reload();
    throw new Error("Session expired");
  }
  return res;
}

export async function loginWithEmail(email, password) {
  const res = await fetch(apiUrl("/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Login failed");
  setAuth({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
  return data;
}

export async function registerWithEmail(email, password, name) {
  const res = await fetch(apiUrl("/auth/register"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Registration failed");
  setAuth({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
  return data;
}

export async function loginWithGoogle(idToken) {
  const res = await fetch(apiUrl("/auth/google"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Google login failed");
  setAuth({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
  return data;
}

export async function loginWithYandex(code) {
  const res = await fetch(apiUrl("/auth/yandex"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Yandex login failed");
  setAuth({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
  return data;
}

export async function migrateData(data) {
  const res = await apiFetch("/auth/migrate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data }),
  });
  return res.json();
}

export async function fetchUserData() {
  const res = await apiFetch("/api/user/data");
  return res.json();
}

export async function deleteAccount() {
  const res = await apiFetch("/api/user/account", { method: "DELETE" });
  return res.json();
}

export function logout() {
  clearAuth();
  window.location.reload();
}

export async function sendVerificationCode() {
  const res = await apiFetch("/auth/send-verify", { method: "POST" });
  return res.json();
}

export async function verifyEmail(code) {
  const res = await apiFetch("/auth/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  return res.json();
}

export async function forgotPassword(email) {
  const res = await fetch(apiUrl("/auth/forgot-password"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Failed to send reset code");
  return data;
}

export async function resetPassword(email, code, password) {
  const res = await fetch(apiUrl("/auth/reset-password"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Password reset failed");
  return data;
}
