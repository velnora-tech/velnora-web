window.AppComponents = {};

window.API_BASE = window.location.protocol === "file:" ? "http://localhost:8080" : "";

window.apiFetch = async (url, options = {}) => {
  const token = localStorage.getItem("velnora_token");
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const response = await fetch(`${window.API_BASE}${url}`, {
    ...options,
    headers,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Request failed");
  }
  if (response.status === 204) return null;
  return response.json().catch(() => null);
};

window.apiUpload = async (url, formData) => {
  const token = localStorage.getItem("velnora_token");
  const headers = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const response = await fetch(`${window.API_BASE}${url}`, {
    method: "POST",
    headers,
    body: formData,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Upload failed");
  }
  return response.json();
};
