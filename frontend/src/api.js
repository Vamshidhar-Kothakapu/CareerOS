const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function getTokens() {
  return {
    access: localStorage.getItem("wayfare_access"),
    refresh: localStorage.getItem("wayfare_refresh"),
  };
}

function setTokens(access, refresh) {
  if (access) localStorage.setItem("wayfare_access", access);
  if (refresh) localStorage.setItem("wayfare_refresh", refresh);
}

function clearTokens() {
  localStorage.removeItem("wayfare_access");
  localStorage.removeItem("wayfare_refresh");
  localStorage.removeItem("wayfare_user");
}

async function request(path, { method = "GET", body, auth = false, retry = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const { access } = getTokens();
    if (access) headers["Authorization"] = `Bearer ${access}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  // Access token expired — try a silent refresh once, then replay the request.
  if (res.status === 401 && auth && retry) {
    const { refresh } = getTokens();
    if (refresh) {
      try {
        const r = await fetch(`${BASE_URL}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refresh }),
        });
        if (r.ok) {
          const data = await r.json();
          setTokens(data.access_token, null);
          return request(path, { method, body, auth, retry: false });
        }
      } catch {
        // fall through to error below
      }
    }
    clearTokens();
    throw new ApiError("Your session expired. Please sign in again.", 401);
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) {
        message = typeof data.detail === "string"
          ? data.detail
          : data.detail?.[0]?.msg || message;
      }
    } catch {
      // ignore parse errors, keep default message
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return null;
  return res.json();
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export const auth = {
  async signup(full_name, email, password) {
    const data = await request("/auth/signup", { method: "POST", body: { full_name, email, password } });
    setTokens(data.access_token, data.refresh_token);
    localStorage.setItem("wayfare_user", JSON.stringify(data.user));
    return data.user;
  },
  async login(email, password) {
    const data = await request("/auth/login", { method: "POST", body: { email, password } });
    setTokens(data.access_token, data.refresh_token);
    localStorage.setItem("wayfare_user", JSON.stringify(data.user));
    return data.user;
  },
  async logout() {
    const { refresh } = getTokens();
    try {
      if (refresh) await request("/auth/logout", { method: "POST", body: { refresh_token: refresh } });
    } finally {
      clearTokens();
    }
  },
  async me() {
    return request("/auth/me", { auth: true });
  },
  currentUser() {
    const raw = localStorage.getItem("wayfare_user");
    return raw ? JSON.parse(raw) : null;
  },
  isAuthed() {
    return !!getTokens().access;
  },
};

export const applications = {
  list(status) {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return request(`/applications${qs}`, { auth: true });
  },
  stats() {
    return request("/applications/stats", { auth: true });
  },
  create(payload) {
    return request("/applications", { method: "POST", body: payload, auth: true });
  },
  update(id, payload) {
    return request(`/applications/${id}`, { method: "PUT", body: payload, auth: true });
  },
  remove(id) {
    return request(`/applications/${id}`, { method: "DELETE", auth: true });
  },
};

export const resumes = {
  list() {
    return request("/resumes", { auth: true });
  },
  async fetchBlob(id) {
    const { access } = getTokens();
    const res = await fetch(`${BASE_URL}/resumes/${id}/download`, {
      headers: access ? { Authorization: `Bearer ${access}` } : {},
    });
    if (!res.ok) throw new ApiError(`Couldn't load resume (${res.status})`, res.status);
    return res.blob();
  },
  async upload(file) {
    const { access } = getTokens();
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${BASE_URL}/resumes`, {
      method: "POST",
      headers: access ? { Authorization: `Bearer ${access}` } : {},
      body: formData,
    });

    if (!res.ok) {
      let message = `Upload failed (${res.status})`;
      try {
        const data = await res.json();
        if (data?.detail) message = typeof data.detail === "string" ? data.detail : message;
      } catch {
        // ignore parse errors, keep default message
      }
      throw new ApiError(message, res.status);
    }
    return res.json();
  },
  async download(id, filename) {
    const { access } = getTokens();
    const res = await fetch(`${BASE_URL}/resumes/${id}/download`, {
      headers: access ? { Authorization: `Bearer ${access}` } : {},
    });
    if (!res.ok) throw new ApiError(`Download failed (${res.status})`, res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || "resume";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  async view(id) {
    const { access } = getTokens();
    const res = await fetch(`${BASE_URL}/resumes/${id}/download`, {
      headers: access ? { Authorization: `Bearer ${access}` } : {},
    });
    if (!res.ok) throw new ApiError(`Couldn't open resume (${res.status})`, res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },
  remove(id) {
    return request(`/resumes/${id}`, { method: "DELETE", auth: true });
  },
};
