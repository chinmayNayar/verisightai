import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
const AI_SERVICE_URL =
  process.env.NEXT_PUBLIC_AI_SERVICE_URL || process.env.NEXT_PUBLIC_AI_BASE_URL || "http://localhost:8001";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

/** Same-origin client for Next.js API routes (e.g. keys proxy) */
const sameOriginApi = axios.create({
  baseURL: "",
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

export const aiApi = axios.create({
  baseURL: AI_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Types
export interface VideoScan {
  id: string;
  video_id: string;
  s3_url: string;
  status: "queued" | "processing" | "completed" | "failed";
  ai_probability?: number;
  confidence?: number;
  explanation?: string;
  frame_scores?: number[];
  created_at: string;
  updated_at: string;
}

export interface ApiKey {
  id: string;
  name: string;
  key: string;
  last_used?: string;
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  created_at: string;
  last_login_at?: string;
  blocked: boolean;
  scans_count?: number;
}

export interface AdminScan {
  id: string;
  user_id: string;
  video_id: string;
  status: "queued" | "processing" | "completed" | "failed";
  ai_probability?: number;
  confidence?: number;
  created_at: string;
}

export interface AdminUsageMetrics {
  total_users: number;
  total_scans: number;
  scans_last_24h: number;
  avg_confidence: number;
  top_countries?: { country: string; count: number }[];
}

export interface AdminRevenueMetrics {
  mrr: number;
  arr: number;
  arpu: number;
  active_subscriptions: number;
  churn_rate: number;
}

export interface SystemHealth {
  status: "healthy" | "degraded" | "down";
  services: {
    name: string;
    status: "healthy" | "degraded" | "down";
    latency_ms?: number;
  }[];
  db_connected: boolean;
  redis_connected: boolean;
  queue_backlog: number;
  last_check: string;
}

// Video Processing API
export const videoApi = {
  upload: async (file: File, onProgress?: (progress: number) => void) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post("/videos/upload", formData, {
      headers: { Accept: "application/json" },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      },
    });

    return response.data;
  },

  /** Process via backend (uses X-API-Key; saves result to scan history) */
  processWithKey: async (videoId: string, s3Url: string, apiKey: string) => {
    const response = await api.post(`/videos/${videoId}/process`, { s3_url: s3Url }, {
      headers: { "X-API-Key": apiKey },
    });
    return response.data;
  },

  process: async (videoId: string, s3Url: string) => {
    const response = await aiApi.post("/analyze/json", {
      video_id: videoId,
      s3_url: s3Url,
      frames_count: 0,
      audio_file: "",
      frames_dir: "",
    });
    return response.data;
  },

  getResult: async (videoId: string) => {
    const response = await aiApi.get(`/videos/${videoId}/result`);
    return response.data;
  },

  getScans: async () => {
    const response = await api.get("/videos/scans");
    return response.data;
  },

  downloadReport: async (videoId: string) => {
    const response = await api.get(`/videos/${videoId}/report`, {
      responseType: "blob",
    });
    return response.data;
  },
};

// API Keys API (via Next.js proxy so X-Admin-Secret is server-side only)
export const apiKeysApi = {
  list: async (): Promise<ApiKey[]> => {
    const response = await sameOriginApi.get("/api/keys");
    const data = response.data;
    const list = Array.isArray(data) ? data : (data?.keys ?? []);
    return list.map((k: { id: number; label?: string; name?: string; key: string; last_used_at?: string; created_at?: string }) => ({
      id: String(k.id),
      name: k.label ?? k.name ?? "API Key",
      key: k.key,
      last_used: k.last_used_at,
      created_at: k.created_at ?? new Date().toISOString(),
    }));
  },

  create: async (name: string) => {
    const response = await sameOriginApi.post("/api/keys", { name });
    const k = response.data;
    return {
      id: String(k.id),
      name: k.label ?? k.name ?? name,
      key: k.key,
      last_used: k.last_used_at,
      created_at: k.created_at ?? new Date().toISOString(),
    };
  },

  delete: async (id: string) => {
    await sameOriginApi.delete(`/api/keys/${id}`);
  },
};

// Admin API
export const adminApi = {
  getUsers: async () => {
    const response = await api.get<AdminUser[]>("/admin/users");
    return response.data;
  },

  blockUser: async (userId: string) => {
    await api.post(`/admin/users/${userId}/block`);
  },

  unblockUser: async (userId: string) => {
    await api.post(`/admin/users/${userId}/unblock`);
  },

  getScans: async () => {
    const response = await api.get<AdminScan[]>("/admin/scans");
    return response.data;
  },

  getUsageMetrics: async () => {
    const response = await api.get<AdminUsageMetrics>("/admin/analytics/usage");
    return response.data;
  },

  getRevenueMetrics: async () => {
    const response = await api.get<AdminRevenueMetrics>("/admin/analytics/revenue");
    return response.data;
  },

  getSystemHealth: async () => {
    const response = await api.get<SystemHealth>("/admin/system/health");
    return response.data;
  }
};

