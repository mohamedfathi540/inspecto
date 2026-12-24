import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser, Locale } from "@/types";

// TODO(security): Migrate Bearer token persistence from localStorage to HttpOnly Secure cookies
// once the FastAPI backend supports cookie-based sessions + CSRF double-submit tokens.

export type ThemeMode = "light" | "dark";

function applyDocumentLocale(locale: Locale) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }
}

function applyDocumentTheme(theme: ThemeMode) {
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  locale: Locale;
  theme: ThemeMode;
  soundEnabled: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  setUser: (user: AuthUser) => void;
  logout: () => void;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleSound: () => void;
  isAdmin: () => boolean;
  hasPermission: (perm: string) => boolean;
  hasAnyPermission: (perms: string[]) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      locale: "en",
      theme: "light",
      soundEnabled: true,

      setAuth: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      logout: () => set({ token: null, user: null }),

      setLocale: (locale) => {
        applyDocumentLocale(locale);
        set({ locale });
      },

      setTheme: (theme) => {
        applyDocumentTheme(theme);
        set({ theme });
      },

      toggleTheme: () => {
        const next: ThemeMode = get().theme === "dark" ? "light" : "dark";
        applyDocumentTheme(next);
        set({ theme: next });
      },

      toggleSound: () => set({ soundEnabled: !get().soundEnabled }),

      isAdmin: () => get().user?.role === "admin",

      hasPermission: (perm) => {
        const user = get().user;
        if (!user) return false;
        if (user.role === "admin") return true;
        return Array.isArray(user.permissions) && user.permissions.includes(perm);
      },

      hasAnyPermission: (perms) => {
        const user = get().user;
        if (!user) return false;
        if (user.role === "admin") return true;
        const owned = new Set(user.permissions || []);
        return perms.some((p) => owned.has(p));
      },
    }),
    {
      name: "inspecto-auth",
      onRehydrateStorage: () => (state) => {
        if (state?.locale) {
          applyDocumentLocale(state.locale);
        }
        if (state?.theme) {
          applyDocumentTheme(state.theme);
        }
      },
    }
  )
);
