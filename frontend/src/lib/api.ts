const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Helper for local storage token access
const getAccessToken = () => typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
const getRefreshToken = () => typeof window !== "undefined" ? localStorage.getItem("refreshToken") : null;

const setTokens = (access: string, refresh: string) => {
  if (typeof window !== "undefined") {
    localStorage.setItem("accessToken", access);
    localStorage.setItem("refreshToken", refresh);
  }
};

const clearTokens = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userRole");
  }
};

async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const token = getAccessToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  // Ensure JSON requests set content-type
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && getRefreshToken()) {
    // Attempt token refresh
    try {
      const refreshRes = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: getRefreshToken() }),
      });
      if (refreshRes.ok) {
        const data = await refreshRes.json();
        setTokens(data.access_token, data.refresh_token);
        
        // Retry original request
        headers.set("Authorization", `Bearer ${data.access_token}`);
        const retryRes = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          headers,
        });
        if (retryRes.ok) return await retryRes.json();
      }
    } catch (e) {
      console.error("Token refresh failed", e);
      clearTokens();
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: "Unknown server error" }));
    throw new Error(errorData.detail || "Request failed");
  }

  // Handle file streaming responses
  const contentType = response.headers.get("content-type");
  if (contentType && (contentType.includes("application/pdf") || contentType.includes("spreadsheetml"))) {
    return await response.blob();
  }

  return await response.json();
}

export const api = {
  // Authentication
  auth: {
    login: async (credentials: any) => {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      });
      setTokens(data.access_token, data.refresh_token);
      localStorage.setItem("userRole", data.role);
      return data;
    },
    signup: (user: any) => apiFetch("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(user),
    }),
    me: () => apiFetch("/api/auth/me"),
    logout: () => {
      clearTokens();
    },
    forgotPassword: (email: string) => apiFetch("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
    verifyOtp: (email: string, otp: string) => apiFetch("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    }),
  },

  // Students
  students: {
    list: (params: { search?: string; departmentId?: number; semesterId?: number; skip?: number; limit?: number }) => {
      const q = new URLSearchParams();
      if (params.search) q.append("search", params.search);
      if (params.departmentId) q.append("department_id", String(params.departmentId));
      if (params.semesterId) q.append("semester_id", String(params.semesterId));
      if (params.skip) q.append("skip", String(params.skip));
      if (params.limit) q.append("limit", String(params.limit));
      return apiFetch(`/api/students/?${q.toString()}`);
    },
    get: (id: number) => apiFetch(`/api/students/${id}`),
    update: (id: number, data: any) => apiFetch(`/api/students/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    delete: (id: number) => apiFetch(`/api/students/${id}`, {
      method: "DELETE",
    }),
    predict: (id: number) => apiFetch(`/api/students/${id}/predict`),
    recommendations: (id: number) => apiFetch(`/api/students/${id}/subject-recommendations`),
    stats: (id: number) => apiFetch(`/api/students/${id}/stats`),
    downloadReportCard: async (id: number, rollNumber: string) => {
      const blob = await apiFetch(`/api/students/${id}/report-card`);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report_card_${rollNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
  },

  // Faculty
  faculty: {
    list: () => apiFetch("/api/faculty/"),
    mySubjects: () => apiFetch("/api/faculty/my-subjects"),
    recordMarks: (data: { student_id: number; subject_id: number; exam_type: string; marks_obtained: number; max_marks: number }) => 
      apiFetch("/api/faculty/marks", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },

  // Departments
  departments: {
    list: () => apiFetch("/api/departments/"),
    create: (data: any) => apiFetch("/api/departments/", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    stats: (id: number) => apiFetch(`/api/departments/${id}/stats`),
    exportReport: async (id: number, deptCode: string) => {
      const blob = await apiFetch(`/api/departments/${id}/export`);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `department_report_${deptCode}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
  },

  // Analytics & Import
  analytics: {
    collegeOverall: () => apiFetch("/api/analytics/college-overall"),
    importFile: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return apiFetch("/api/analytics/import", {
        method: "POST",
        body: formData,
      });
    },
  },
};
