import {useState} from "react";
import {Link,Navigate} from "react-router-dom";
import {useAuth} from "../../../context/AuthContext";
import {goToWorkspace} from "../../../../../../shared/auth-client.mjs";
import Button from "../../../components/common/Button";
import {usePortalPreferences} from "../portalText";
import PortalControls from "./PortalControls";
export default function LoginForm(){
 const prefs=usePortalPreferences(), {t}=prefs;
 const {login,user,authReady}=useAuth();
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 if(authReady&&user)return <Navigate to="/dashboard" replace/>;
 async function submit(e){
  e.preventDefault();setError("");setBusy(true);
  try{goToWorkspace(await login(email,password));}catch{setError(t.error);setBusy(false);}
 }
 return <form onSubmit={submit} className="mx-auto w-full max-w-md space-y-4 rounded-lg bg-white p-6 shadow">
 <PortalControls {...prefs}/><h1 className="text-2xl font-semibold">{t.login}</h1>
 {error&&<p role="alert" className="rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}
 <label className="block text-sm">{t.email}<input required type="email" maxLength={150} autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full rounded border p-2"/></label>
 <label className="block text-sm">{t.password}<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full rounded border p-2"/></label>
 <Button disabled={busy||!authReady} className="w-full">{busy?t.wait:t.submit}</Button>
 <Link to="/register" className="block text-center text-teal-700">{t.register}</Link>
 </form>;
}
