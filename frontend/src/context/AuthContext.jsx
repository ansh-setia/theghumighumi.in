import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, setUserToken, setParentToken, clearTokens, formatErr } from "@/lib/api";
import { setUserContext, clearUserContext } from "@/sentry";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("gg_user") || "null"); } catch { return null; }
  });
  const [parentTrip, setParentTrip] = useState(() => {
    try { return JSON.parse(localStorage.getItem("gg_parent_trip") || "null"); } catch { return null; }
  });
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem("gg_token");
    if (token) {
      try {
        const { data } = await api.get("/auth/me");
        setUser(data);
        localStorage.setItem("gg_user", JSON.stringify(data));
      } catch {
        clearTokens();
        setUser(null);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (user) {
      setUserContext(user);
    } else {
      clearUserContext();
    }
  }, [user]);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    setUserToken(data.access_token);
    localStorage.setItem("gg_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    setUserToken(data.access_token);
    localStorage.setItem("gg_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const googleAuth = async ({ credential, referral_code }) => {
    const { data } = await api.post("/auth/google", { credential, referral_code });
    setUserToken(data.access_token);
    localStorage.setItem("gg_user", JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const parentLogin = async (trip_code, password) => {
    const { data } = await api.post("/auth/parent-login", { trip_code, password });
    setParentToken(data.access_token);
    localStorage.setItem("gg_parent_trip", JSON.stringify(data.trip));
    setParentTrip(data.trip);
    return data.trip;
  };

  const logout = () => {
    clearTokens();
    setUser(null);
    setParentTrip(null);
  };

  return (
    <AuthCtx.Provider value={{ user, parentTrip, ready, login, register, googleAuth, parentLogin, logout, refresh }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
export { formatErr };
