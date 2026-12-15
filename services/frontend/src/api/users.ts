import { api } from "./client";
import type { UserRole } from "@/types/auth";

export interface UserRead {
  id: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface UserListResponse {
  items: UserRead[];
  total: number;
  page: number;
  page_size: number;
}

export const usersApi = {
  list: async (page = 1, page_size = 20) =>
    (
      await api.get<UserListResponse>("/v1/users", {
        params: { page, page_size },
      })
    ).data,

  toggleBlock: async (id: string) =>
    (await api.patch<UserRead>(`/v1/users/${id}/block`)).data,
};
