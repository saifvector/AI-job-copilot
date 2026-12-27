import { create } from 'zustand';
import { apiClient, type AuthUser } from '@/services/api-client';
import { useUserStore } from '@/store/user-store';

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  initialized: boolean;
  error: string | null;
  fetchMe: () => Promise<AuthUser | null>;
  setUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  initialized: false,
  error: null,

  fetchMe: async () => {
    set({ isLoading: true, error: null });
    try {
      const user = await apiClient.getMe();
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
        initialized: true,
        error: null,
      });
      useUserStore.getState().setCurrentUser({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      });
      return user;
    } catch {
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        initialized: true,
        error: null,
      });
      useUserStore.getState().reset();
      return null;
    }
  },

  setUser: (user) => {
    set({
      user,
      isAuthenticated: !!user,
      initialized: true,
      error: null,
    });
    if (user) {
      useUserStore.getState().setCurrentUser({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
      });
    } else {
      useUserStore.getState().reset();
    }
  },

  logout: async () => {
    try {
      await apiClient.logout();
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        initialized: true,
        error: null,
      });
      useUserStore.getState().reset();
    }
  },

  logoutAll: async () => {
    try {
      await apiClient.logoutAll();
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        initialized: true,
        error: null,
      });
      useUserStore.getState().reset();
    }
  },

  clear: () => {
    set({
      user: null,
      isAuthenticated: false,
      initialized: true,
      error: null,
    });
    useUserStore.getState().reset();
  },
}));
