// Vite only exposes variables prefixed with VITE_ to the browser.
// Local dev: VITE_API_URL=/api (Vite proxies /api to the backend).
// Production: VITE_API_URL=https://your-backend.onrender.com/api
function normalizeApiBase(value) {
  const base = String(value || "").trim().replace(/\/+$/, "");
  if (!base) return "/api";
  return /\/api$/i.test(base) ? base : `${base}/api`;
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_URL);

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
    throw new Error("Unable to reach the server. Check your connection or VITE_API_URL.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  getItems: () => request("/items"),
  createItem: (payload) => request("/items", { method: "POST", body: JSON.stringify(payload) }),
  deleteItem: (id) => request(`/items/${id}`, { method: "DELETE" }),
  checkout: (payload) => request("/bills/checkout", { method: "POST", body: JSON.stringify(payload) }),
  getBills: () => request("/bills")
};
