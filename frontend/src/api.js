const local = ["localhost", "127.0.0.1"].includes(location.hostname);
export const origin = (
  window.NEXUS_API ||
  import.meta.env.VITE_API_URL ||
  (local ? "http://localhost:8000" : "")
).replace(/\/$/, "");
const key = "nexus:session:" + origin;
export function session(data) {
  if (data)
    sessionStorage.setItem(
      key,
      JSON.stringify({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      })
    );
  else sessionStorage.removeItem(key);
}
const tokens = () => JSON.parse(sessionStorage.getItem(key) || "{}");
export const signedIn = () => !!tokens().accessToken;
let refreshing;
async function renew() {
  try {
    const data = await api(
      "/users/refresh-token",
      "POST",
      { refreshToken: tokens().refreshToken },
      false
    );
    session(data);
  } catch (error) {
    session();
    window.dispatchEvent(new Event("expired"));
    throw error;
  } finally {
    refreshing = null;
  }
}
export async function api(path, method = "GET", body, retry = true) {
  if (!origin) throw Error("The live service is not connected yet.");
  const headers = {};
  const token = tokens().accessToken;
  if (token) headers.Authorization = "Bearer " + token;
  if (body && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(origin + "/api/v1" + path, {
      headers,
      method,
      body,
      credentials: "omit",
      signal: AbortSignal.timeout(body instanceof FormData ? 240000 : 90000),
    });
  } catch {
    throw Error(
      "Nexus could not reach the server. It may still be waking up. Please try again."
    );
  }
  if (response.status === 401 && token && retry) {
    if (token === tokens().accessToken) await (refreshing ||= renew());
    return api(
      path,
      method,
      body instanceof FormData ? body : body && JSON.parse(body),
      false
    );
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success)
    throw Error(result?.message || "Server unavailable. Try again shortly.");
  return result.data;
}
