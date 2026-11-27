function normalizeApiBase(rawBase) {
  const trimmed = String(rawBase || "").trim().replace(/\/$/, "");
  if (!trimmed) return "";
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

const configuredBase =
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE;

const API_BASE_URL =
  normalizeApiBase(configuredBase) ||
  (import.meta.env.DEV
    ? "http://localhost:4000/api"
    : (typeof window !== "undefined" ? `${window.location.origin}/api` : "/api"));

async function request(path, options = {}, token = "") {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const resolvedToken =
    token ||
    (typeof window !== "undefined"
      ? localStorage.getItem("adminToken") || localStorage.getItem("accessToken") || ""
      : "");

  if (resolvedToken) {
    headers.Authorization = `Bearer ${resolvedToken}`;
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

export const adminAuthApi = {
  login: (email, password) => 
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  
  getMe: (token) => request("/auth/me", {}, token),
};

export const adminReportsApi = {
  // Get reports pending review
  listReviewReports: (token, status = "ALL") =>
    request(`/reports/review?status=${encodeURIComponent(status)}`, {}, token),
  
  // Make a decision on a report
  makeDecision: (reportId, decision, reason, token) =>
    request(`/reports/${reportId}/decision`, {
      method: "PATCH",
      body: JSON.stringify({ status: decision, reason }),
    }, token),
  
  // Get stats for reports
  getStats: (token) => request("/reports/stats", {}, token),
};


export const adminDashboardApi = {
  getSummary: (token) => request("/dashboard/summary", {}, token),
};

export const adminAlertsApi = {
  listAlerts: (token) => request("/alerts", {}, token),
};

export const adminControlApi = {
  getControl: (token) => request("/sources/control", {}, token),
  updateControl: (payload, token) =>
    request(
      "/sources/control",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      token
    ),
};

