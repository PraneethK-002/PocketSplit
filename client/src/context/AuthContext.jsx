import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("pocketsplit_token")));

  useEffect(() => {
    const token = localStorage.getItem("pocketsplit_token");
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    api
      .get("/auth/me")
      .then((r) => {
        if (active) setUser(r.data.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (data) => {
    const r = await api.post("/auth/login", data);
    localStorage.setItem("pocketsplit_token", r.data.token);
    setUser(r.data.user);
  }, []);

  const register = useCallback(async (data) => {
    const r = await api.post("/auth/register", data);
    localStorage.setItem("pocketsplit_token", r.data.token);
    setUser(r.data.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("pocketsplit_token");
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
