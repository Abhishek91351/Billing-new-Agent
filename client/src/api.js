const API = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

export const api = {
  getItems: () => request("/items"),
  createItem: (payload) => request("/items", { method: "POST", body: JSON.stringify(payload) }),
  deleteItem: (id) => request(`/items/${id}`, { method: "DELETE" }),
  checkout: (payload) => request("/bills/checkout", { method: "POST", body: JSON.stringify(payload) }),
  getBills: () => request("/bills")
};
