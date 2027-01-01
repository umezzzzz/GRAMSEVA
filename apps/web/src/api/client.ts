const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
  role: "CITIZEN" | "VOLUNTEER" | "DEPARTMENT_OFFICIAL" | "PANCHAYAT_ADMIN" | "SUPER_ADMIN";
  village: string;
  ward: string;
  preferred_language: "en" | "kn";
  notifications_enabled: boolean;
  is_active: boolean;
}

export interface Category {
  id: number;
  slug: string;
  name_en: string;
  name_kn: string;
  description_en: string;
  description_kn: string;
  icon: string;
  default_department_id: number | null;
}

export interface Department {
  id: number;
  code: string;
  name_en: string;
  name_kn: string;
  description: string;
  contact_email?: string;
  head_official_id?: number | null;
  head_official_name?: string | null;
  is_active: boolean;
}

export interface StatusHistoryItem {
  id: number;
  from_status: string | null;
  to_status: string;
  changed_by: string;
  changed_by_role?: string;
  remarks: string;
  created_at: string;
}

export interface ComplaintComment {
  id: number;
  author_id: number;
  author_name: string;
  author_role?: string;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export interface Attachment {
  id: number;
  public_token: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  url: string;
}

export interface Complaint {
  id: number;
  reference_id: string;
  title: string;
  description?: string;
  category: Category | null;
  village: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  priority: string;
  status: string;
  department: Department | null;
  citizen_name?: string;
  assigned_volunteer_name?: string | null;
  assigned_official_name?: string | null;
  resolution_remarks?: string | null;
  rejection_reason?: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
  status_history?: StatusHistoryItem[];
  comments?: ComplaintComment[];
  attachments?: Attachment[];
}

export interface DashboardStats {
  summary: {
    total: number;
    submitted: number;
    under_review: number;
    assigned: number;
    in_progress: number;
    resolved: number;
    rejected: number;
    reopened: number;
    pending: number;
  };
  by_status: { status: string; count: number }[];
  by_category: { name_en: string; name_kn: string; count: number }[];
  by_department: { department: string; count: number }[];
  recent_complaints: Complaint[];
}

export function getToken(): string | null {
  return localStorage.getItem("gramseva_token");
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function getApiBase(): string {
  return API_BASE;
}
