export class ApiError extends Error {
  constructor(message, status, codes = []) {
    super(message);
    this.status = status;
    this.codes = codes;
  }
}

/* True when a request may succeed later: no connection, a server fault or rate limiting. */
export const isTemporary = (error) => error.status === 0 || error.status >= 500 || error.status === 429;

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => { onUnauthorized = handler; };
export const expireSession = () => onUnauthorized();

async function send(path, options) {
  try {
    return await fetch(`/api${path}`, { credentials: "same-origin", cache: "no-store", ...options });
  } catch {
    throw new ApiError("common.networkError", 0);
  }
}

async function failure(response) {
  let body = null;
  try { body = await response.json(); } catch { /* not a JSON error body */ }
  return new ApiError(body?.message || "common.requestFailed", response.status, body?.errors ?? []);
}

/* A 401 outside the sign-in endpoints means the session ended, unless the caller handles it. */
async function request(path, options, { expireOn401 = true } = {}) {
  const response = await send(path, options);
  if (!response.ok) {
    const error = await failure(response);
    if (error.status === 401 && expireOn401 && !path.startsWith("/auth/")) onUnauthorized();
    throw error;
  }
  return response;
}

async function json(response) {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const get = (path) => request(path).then(json);

async function write(method, path, body, settings) {
  const csrf = await get("/auth/csrf");
  const headers = { [csrf.headerName]: csrf.token };
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  const payload = body === undefined || isForm ? body : JSON.stringify(body);
  return request(path, { method, headers, body: payload }, settings).then(json);
}

export const post = (path, body, settings) => write("POST", path, body, settings);
export const put = (path, body) => write("PUT", path, body);
export const patch = (path, body) => write("PATCH", path, body);

export const download = (path) => request(path).then((response) => response.blob());
