import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, setAuthToken, setUnauthorizedHandler } from "../services/api";
import { KEYS, storage } from "../services/storage";
import type { User } from "../services/types";
import { useTheme } from "../theme";

type Session = { token: string; user: User; needs_profile?: boolean };

type AuthContextType = {
  user: User | null;
  /** kept so the older LoginStatus component keeps working */
  userEmail: string | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (body: Record<string, unknown>) => Promise<void>;
  acceptSession: (s: Session) => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: (u: User) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { setDark } = useTheme();

  const applyUser = useCallback((u: User) => {
    setUserState(u);
    setDark(!!u.dark_mode);
  }, [setDark]);

  const signOut = useCallback(() => {
    setAuthToken(null);
    storage.remove(KEYS.token);
    setUserState(null);
  }, []);

  const acceptSession = useCallback(async (s: Session) => {
    setAuthToken(s.token);
    await storage.set(KEYS.token, s.token);
    applyUser(s.user);
  }, [applyUser]);

  // Restore the previous session on app start
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    (async () => {
      const token = await storage.get(KEYS.token);
      if (token) {
        setAuthToken(token);
        try { applyUser(await api.get<User>("/auth/me")); } catch { /* offline or expired: stay logged out */ setAuthToken(null); }
      }
      setLoading(false);
    })();
    return () => setUnauthorizedHandler(null);
  }, [applyUser, signOut]);

  const login = useCallback(async (identifier: string, password: string) => {
    await acceptSession(await api.post<Session>("/auth/login", { identifier, password }));
  }, [acceptSession]);

  const register = useCallback(async (body: Record<string, unknown>) => {
    await acceptSession(await api.post<Session>("/auth/register", body));
  }, [acceptSession]);

  const refreshUser = useCallback(async () => {
    try { const u = await api.get<User>("/auth/me"); setUserState(u); return u; } catch { return null; }
  }, []);

  const value = useMemo<AuthContextType>(() => ({
    user, userEmail: user?.email ?? null, loading, login, register, acceptSession, refreshUser, setUser: applyUser, signOut,
  }), [user, loading, login, register, acceptSession, refreshUser, applyUser, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
