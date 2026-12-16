export type UserRole = "admin" | "customer";

export interface UserMe {
  id: string;
  email: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
}

export interface UserMeUpdate {
  email?: string;
  full_name?: string | null;
  phone?: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface AdminActivateRequest {
  email: string;
  password: string;
}
