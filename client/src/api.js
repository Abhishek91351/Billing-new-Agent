// Vite only exposes variables prefixed with VITE_ to the browser.
// Local dev: VITE_API_URL=/api (Vite proxies /api to the backend).
// Production: VITE_API_URL=https://your-backend.onrender.com/api
function normalizeApiBase(value) {
  const base = String(value || "").trim().replace(/\/+$/, "");
  if (!base) return "/api";
  return /\/api$/i.test(base) ? base : `${base}/api`;
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_URL);

function configHint() {
  return import.meta.env.PROD
    ? "Set VITE_API_URL in Vercel to your backend URL (for example https://your-service.onrender.com/api), then redeploy."
    : "Set VITE_API_URL in client/.env or use the Vite proxy.";
}

async function parseBody(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request(path, options = {}) {
  const { headers, ...rest } = options;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        ...(headers || {})
      }
    });
  } catch {
    throw new Error(`Unable to reach the API at ${API_BASE}. ${configHint()}`);
  }

  const data = await parseBody(res);

  if (!res.ok) {
    const message =
      data && typeof data === "object" && data.message
        ? data.message
        : `Request failed (${res.status})`;
    throw new Error(message);
  }

  // A string here means the server returned HTML (usually index.html from a
  // frontend rewrite), not JSON from the Express API.
  if (typeof data === "string") {
    throw new Error(`The API at ${API_BASE} returned a non-JSON response. ${configHint()}`);
  }

  return data;
}

async function requestArray(path, options) {
  const data = await request(path, options);
  if (!Array.isArray(data)) {
    throw new Error(`The API at ${API_BASE}${path} did not return a list. ${configHint()}`);
  }
  return data;
}

export const api = {
  getItems: () => requestArray("/items"),
  createItem: (payload) => request("/items", { method: "POST", body: JSON.stringify(payload) }),
  deleteItem: (id) => request(`/items/${id}`, { method: "DELETE" }),
  checkout: (payload) => request("/bills/checkout", { method: "POST", body: JSON.stringify(payload) }),
  getBills: () => requestArray("/bills")
};
