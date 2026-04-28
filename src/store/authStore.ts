import { create } from "zustand";

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
  createdAt?: string;
};

type AuthState = {
  accessToken: string | null;
  user: AuthUser | null;
  hydrated: boolean;
  setSession: (user: AuthUser, accessToken: string) => void;
  hydrate: () => void;
  logout: () => void;
};

const storageKey = "langlab.session.v1";

function readStorage(): { accessToken: string; user: AuthUser } | null {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { accessToken: string; user: AuthUser };
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  user: null,
  hydrated: false,
  setSession: (user, accessToken) => {
    localStorage.setItem(storageKey, JSON.stringify({ user, accessToken }));
    set({ user, accessToken, hydrated: true });
  },
  hydrate: () => {
    const s = readStorage();
    if (s) set({ user: s.user, accessToken: s.accessToken, hydrated: true });
    else set({ hydrated: true });
  },
  logout: () => {
    localStorage.removeItem(storageKey);
    set({ user: null, accessToken: null, hydrated: true });
  },
}));
