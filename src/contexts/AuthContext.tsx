"use client";
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, User } from "@/lib/api";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role: "employee" | "employer") => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const applyToken = useCallback((t: string, u: User) => {
    api.setToken(t);
    setToken(t);
    setUser(u);
  }, []);

  useEffect(() => {
    api.loadToken();
    const stored = localStorage.getItem("hired_token");
    if (stored) {
      api.setToken(stored);
      setToken(stored);
      api
        .me()
        .then((u) => setUser(u))
        .catch(() => {
          api.setToken(null);
          setToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const { token: t, user: u } = await api.login(email, password);
      applyToken(t, u);
    },
    [applyToken]
  );

  const register = useCallback(
    async (email: string, password: string, role: "employee" | "employer") => {
      const { token: t, user: u } = await api.register({ email, password, role });
      applyToken(t, u);
    },
    [applyToken]
  );

  const logout = useCallback(() => {
    api.setToken(null);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
