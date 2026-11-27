export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

async function request(path, options = {}, token = "") {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const isBlob = typeof Blob !== "undefined" && options.body instanceof Blob;
  const isArrayBuffer = typeof ArrayBuffer !== "undefined" && options.body instanceof ArrayBuffer;

  const headers = {
    ...((isFormData || isBlob || isArrayBuffer) ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || "Request failed");
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export const authApi = {
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  googleSignIn: (payload) =>
    request("/auth/google", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  mobileGoogleExchange: (payload) =>
    request("/auth/google/mobile/exchange", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => request("/auth/logout", { method: "POST" }),
  refresh: () => request("/auth/refresh", { method: "POST" }),
  me: (token) => request("/auth/me", { method: "GET" }, token),
};

export const reportsApi = {
  createReport: (payload, token) =>
    request(
      "/reports",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),
  listMyReports: (token) => request("/reports/mine", {}, token),
};

export const storageApi = {
  getSignedUpload: (payload, token) =>
    request(
      "/storage/r2/signed-upload",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),
  upload: async (file, token) => {
    if (!file) {
      return { url: "", key: "" };
    }

    const formData = new FormData();
    formData.append("file", file);

    const response = await request(
      "/storage/r2/upload",
      {
        method: "POST",
        body: formData,
      },
      token
    );

    const uploaded = response?.data || response;

    if (!uploaded?.url || !uploaded?.key) {
      throw new Error("Upload failed");
    }

    return {
      url: uploaded.url,
      key: uploaded.key,
    };
  },
};

export const trustApi = {
  getMyTrust: (token) => request("/trust/me", {}, token),
};

export const alertsApi = {
  listAlerts: (token) => request("/alerts", {}, token),
};

export const dashboardApi = {
  getSummary: (token) => request("/dashboard/summary", {}, token),
};
