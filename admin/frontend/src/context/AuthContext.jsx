import { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user") || "null"); }
    catch { localStorage.removeItem("user"); return null; }
  });
  const [authReady, setAuthReady] = useState(() => !localStorage.getItem("token"));

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  };

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("stagepro:unauthorized", handleUnauthorized);
    if (localStorage.getItem("token")) {
      authService.me()
        .then((freshUser) => {
          localStorage.setItem("user", JSON.stringify(freshUser));
          setUser(freshUser);
        })
        .catch(() => logout())
        .finally(() => setAuthReady(true));
    }
    return () => window.removeEventListener("stagepro:unauthorized", handleUnauthorized);
  }, []);

  const save = ({ token, user }) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    setUser(user);
    return user;
  };
  const login = async (email, password, role) => save(await authService.login(email, password, role));
  const register = async (data) => save(await authService.register(data));
  const updateProfile = async (data) => {
    const u = await authService.updateProfile(user.id, data);
    localStorage.setItem("user", JSON.stringify(u));
    setUser(u);
  };
  return <AuthContext.Provider value={{ user, authReady, login, register, updateProfile, logout }}>{children}</AuthContext.Provider>;
}
