import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { auth as authApi } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authApi.currentUser());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Validate the stored session against the backend on first load.
    (async () => {
      if (authApi.isAuthed()) {
        try {
          const me = await authApi.me();
          setUser(me);
          localStorage.setItem("wayfare_user", JSON.stringify(me));
        } catch {
          setUser(null);
        }
      }
      setReady(true);
    })();
  }, []);

  const login = useCallback(async (email, password) => {
    const u = await authApi.login(email, password);
    setUser(u);
    return u;
  }, []);

  const signup = useCallback(async (name, email, password) => {
    const u = await authApi.signup(name, email, password);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
