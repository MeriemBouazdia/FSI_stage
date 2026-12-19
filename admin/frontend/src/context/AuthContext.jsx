import { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";
import { goToLogin, logout as endSession } from "../../../../shared/auth-client.mjs";
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }) {
  const [user,setUser]=useState(null);
  const [authReady,setAuthReady]=useState(false);
  const logout=async()=>{ await endSession(); setUser(null); goToLogin(); };
  useEffect(()=>{
    let active=true;
    for(const key of ['token','user','encadreur_token','encadreur_user','currentUser']) localStorage.removeItem(key);
    const unauthorized=()=>{setUser(null);goToLogin();};
    window.addEventListener('stagepro:unauthorized',unauthorized);
    authService.me().then(u=>{if(active)setUser(u)}).catch(()=>{}).finally(()=>{if(active)setAuthReady(true)});
    return ()=>{active=false;window.removeEventListener('stagepro:unauthorized',unauthorized)};
  },[]);
  const login=async(email,password)=>{const {user}=await authService.login(email,password);setUser(user);return user};
  const register=async(data)=>{const {user}=await authService.register(data);setUser(user);return user};
  const updateProfile=async(data)=>setUser(await authService.updateProfile(user.id,data));
  return <AuthContext.Provider value={{user,authReady,login,register,updateProfile,logout}}>{children}</AuthContext.Provider>;
}
