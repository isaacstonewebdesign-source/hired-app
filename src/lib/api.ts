const BASE = "/api";

class HiredApiClient {
  private token: string | null = null;

  setToken(t: string | null) {
    this.token = t;
    if (typeof window !== "undefined") {
      if (t) localStorage.setItem("hired_token", t);
      else localStorage.removeItem("hired_token");
    }
  }

  loadToken() {
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("hired_token");
    }
  }

  private async req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || "Request failed");
    return json.data as T;
  }

  get<T>(path: string) { return this.req<T>("GET", path); }
  post<T>(path: string, body?: unknown) { return this.req<T>("POST", path, body); }
  put<T>(path: string, body?: unknown) { return this.req<T>("PUT", path, body); }
  del<T>(path: string) { return this.req<T>("DELETE", path); }

  // Auth
  login(email: string, password: string) {
    return this.post<{ token: string; user: User }>("/auth/login", { email, password });
  }
  register(data: { email: string; password: string; role: "employee" | "employer" }) {
    return this.post<{ token: string; user: User }>("/auth/register", data);
  }
  me() { return this.get<User>("/auth/me"); }

  // Discover
  discover(params?: { limit?: number; location?: string; skill?: string; remote?: string }) {
    const qs = new URLSearchParams(
      Object.entries(params ?? {}).filter(([, v]) => v !== undefined) as [string, string][]
    ).toString();
    return this.get<{ type: string; results: Candidate[] }>(`/discover${qs ? `?${qs}` : ""}`);
  }

  // Swipes
  swipe(swiped_id: string, direction: "like" | "pass" | "super_like") {
    return this.post<{ swipe: unknown; match: Match | null; is_match: boolean }>("/swipes", {
      swiped_id,
      direction,
    });
  }

  // Matches
  matches() { return this.get<Match[]>("/matches"); }
  unmatch(id: string) { return this.del(`/matches/${id}`); }

  // Conversations
  conversations() { return this.get<Conversation[]>("/conversations"); }
  messages(convId: string, params?: { limit?: number; before?: string }) {
    const qs = new URLSearchParams(
      Object.entries(params ?? {}).filter(([, v]) => v !== undefined) as [string, string][]
    ).toString();
    return this.get<Message[]>(`/conversations/${convId}/messages${qs ? `?${qs}` : ""}`);
  }
  sendMessage(convId: string, content: string) {
    return this.post<Message>(`/conversations/${convId}/messages`, { content });
  }

  // Employee profile
  employeeProfile() { return this.get<EmployeeProfile>("/profiles/employee"); }
  createEmployeeProfile(data: Partial<EmployeeProfile>) {
    return this.post<EmployeeProfile>("/profiles/employee", data);
  }
  updateEmployeeProfile(data: Partial<EmployeeProfile>) {
    return this.put<EmployeeProfile>("/profiles/employee", data);
  }

  // Skills
  skills(q?: string) {
    return this.get<Skill[]>(`/skills${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  }
  createSkill(name: string, category?: string) {
    return this.post<Skill>("/skills", { name, category });
  }
  addEmployeeSkill(skill_id: string, proficiency_level?: string) {
    return this.post("/profiles/employee/skills", { skill_id, proficiency_level });
  }
  removeEmployeeSkill(skill_id: string) {
    return this.del(`/profiles/employee/skills?skill_id=${skill_id}`);
  }

  // Credentials
  credentials() { return this.get<Credential[]>("/credentials"); }
  addCredential(data: Partial<Credential>) {
    return this.post<Credential>("/credentials", data);
  }
  deleteCredential(id: string) { return this.del(`/credentials/${id}`); }

  // Preferences
  preferences() { return this.get<JobPreferences>("/preferences"); }
  updatePreferences(data: Partial<JobPreferences>) {
    return this.put<JobPreferences>("/preferences", data);
  }

  // Public profile
  publicProfile(userId: string) {
    return this.get<{ role: string; profile: EmployeeProfile | EmployerProfile }>(
      `/profiles/${userId}`
    );
  }

  // Notifications
  notifications(unread_only?: boolean) {
    return this.get<{ notifications: Notification[]; unread_count: number }>(
      `/notifications${unread_only ? "?unread_only=true" : ""}`
    );
  }
  markRead(ids?: string[]) {
    return this.post("/notifications/read", { notification_ids: ids });
  }
}

export const api = new HiredApiClient();

// Types
export interface User {
  id: string;
  email: string;
  role: "employee" | "employer";
  avatar_url?: string;
  is_verified?: boolean;
  is_active?: boolean;
}

export interface Candidate {
  profile_id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  headline?: string;
  bio?: string;
  location?: string;
  years_of_experience?: number;
  open_to_work?: boolean;
  avatar_url?: string;
  skills?: Skill[];
  remote_preference?: string;
  min_salary?: number;
  max_salary?: number;
  employment_types?: string[];
}

export interface Match {
  id: string;
  employee_id: string;
  employer_id: string;
  matched_at: string;
  is_active: boolean;
  conversation_id?: string;
  // joined fields
  first_name?: string;
  last_name?: string;
  headline?: string;
  company_name?: string;
  industry?: string;
  employee_avatar?: string;
  employer_avatar?: string;
  last_message_at?: string;
}

export interface Conversation {
  id: string;
  match_id: string;
  created_at: string;
  last_message_at?: string;
  other_user_id: string;
  other_name: string;
  other_avatar?: string;
  last_message?: string;
  last_sender_id?: string;
  unread_count: number;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
  sender_avatar?: string;
}

export interface Skill {
  id: string;
  name: string;
  category?: string;
  proficiency_level?: string;
  years_used?: number;
}

export interface Credential {
  id: string;
  type: "degree" | "certification" | "bootcamp" | "course" | "award" | "other";
  title: string;
  institution?: string;
  issued_date?: string;
  expiry_date?: string;
  credential_url?: string;
  description?: string;
}

export interface EmployeeProfile {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  headline?: string;
  bio?: string;
  location?: string;
  resume_url?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  years_of_experience?: number;
  open_to_work?: boolean;
  skills?: Skill[];
  credentials?: Credential[];
}

export interface EmployerProfile {
  id: string;
  user_id: string;
  company_name: string;
  company_description?: string;
  industry?: string;
  company_size?: string;
  website_url?: string;
  logo_url?: string;
  location?: string;
}

export interface JobPreferences {
  id: string;
  employee_profile_id: string;
  job_types?: string[];
  employment_types?: string[];
  min_salary?: number;
  max_salary?: number;
  preferred_locations?: string[];
  remote_preference?: string;
  industries?: string[];
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body?: string;
  is_read: boolean;
  created_at: string;
  metadata?: Record<string, unknown>;
}
