import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "../lib/api";
import { UserFull } from "../types";

interface AuthState {
  user: UserFull | null;
  loading: boolean;
  requestOtp: (phone: string) => Promise<{ message: string; dev_code: string }>;
  verifyOtp: (phone: string, code: string, name?: string) => Promise<UserFull>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserFull | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      setUser(await api.get<UserFull>("/auth/me"));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const requestOtp = (phone: string) =>
    api.post<{ message: string; dev_code: string }>("/auth/request-otp", { phone });

  const verifyOtp = async (phone: string, code: string, name?: string) => {
    const u = await api.post<UserFull>("/auth/verify-otp", { phone, code, name });
    setUser(u);
    return u;
  };

  const logout = async () => {
    await api.post("/auth/logout");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, requestOtp, verifyOtp, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
