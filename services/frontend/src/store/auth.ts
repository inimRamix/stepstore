import { create } from "zustand";

import { authApi } from "@/api/auth";
import { TOKEN_KEY } from "@/constants";
import type { LoginRequest, RegisterRequest, UserMe } from "@/types/auth";

interface AuthState {
  token: string | null;
  user: UserMe | null;
  loading: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  loadMe: () => Promise<void>;
  setToken: (token: string) => Promise<void>;
  logout: () => void;
  updateProfile: (data: { full_name?: string | null;
  phone?: string | null }) => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem(TOKEN_KEY),
  user: null,
  loading: !!localStorage.getItem(TOKEN_KEY),

  login: async (data) => {
    const { access_token } = await authApi.login(data);
    localStorage.setItem(TOKEN_KEY, access_token);
    set({ token: access_token });
    await useAuthStore.getState().loadMe();
  },

  register: async (data) => {
    const { access_token } = await authApi.register(data);
    localStorage.setItem(TOKEN_KEY, access_token);
    set({ token: access_token });
    await useAuthStore.getState().loadMe();
  },

  loadMe: async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      set({ loading: false });
      return;
    }
    set({ loading: true });
    try {
      const user = await authApi.me();
      set({ user });
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      set({ token: null, user: null });
    } finally {
      set({ loading: false });
    }
  },

  setToken: async (token) => {
    localStorage.setItem(TOKEN_KEY, token);
    set({ token });
    await useAuthStore.getState().loadMe();
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    set({ token: null, user: null });
  },

  updateProfile: async (data) => {
    await authApi.updateMe(data);
    await useAuthStore.getState().loadMe();
  },
}));
