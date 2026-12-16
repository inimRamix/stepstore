import { api } from "./client";
import type {
  AdminActivateRequest,
  LoginRequest,
  RegisterRequest,
  TokenResponse,
  UserMe,
} from "@/types/auth";

export interface UserMeUpdate {
  full_name?: string | null;
  phone?: string | null;
}

export const authApi = {
  login: async (data: LoginRequest) =>
    (await api.post<TokenResponse>("/v1/auth/login", data)).data,

  register: async (data: RegisterRequest) =>
    (await api.post<TokenResponse>("/v1/auth/register", data)).data,

  me: async () => (await api.get<UserMe>("/v1/auth/me")).data,

  activateAdmin: async (token: string, data: AdminActivateRequest) =>
    (
      await api.post<TokenResponse>(
        `/v1/admin/activate?token=${encodeURIComponent(token)}`,
        data,
      )
    ).data,

  updateMe: async (data: UserMeUpdate) =>
    (await api.patch<UserMe>("/v1/auth/me", data)).data,
};
