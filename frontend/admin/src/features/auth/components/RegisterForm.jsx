import {useEffect,useState} from "react";
import {Link,Navigate} from "react-router-dom";
import {useAuth} from "../../../context/AuthContext";
import {goToWorkspace,authRequest} from "../../../../../../shared/auth-client.mjs";
import Button from "../../../components/common/Button";
import {usePortalPreferences} from "../portalText";
import PortalControls from "./PortalControls";
export default function RegisterForm(){
 const prefs=usePortalPreferences(),{t}=prefs;const {register,user}=useAuth();
 const [f,setF]=useState({nom:"",email:"",password:"",numeroInscription:"",niveau:"Licence",departmentId:""}),[depts,setDepts]=useState([]),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{authRequest('/departments').then(setDepts).catch(e=>setError(e.message))},[]);
 const set=k=>e=>setF(v=>({...v,[k]:e.target.value}));
 if(user)return <Navigate to="/dashboard" replace/>;
 async function submit(e){e.preventDefault();setBusy(true);setError("");try{goToWorkspace(await register(f))}catch(e){setError(e.message);setBusy(false)}}
 const field=(key,label,type="text",max=150)=><label className="block text-sm">{label}<input required type={type} maxLength={max} value={f[key]} onChange={set(key)} autoComplete={key==="password"?"new-password":undefined} minLength={key==="password"?8:undefined} className="mt-1 w-full rounded border p-2"/></label>;
 return <form onSubmit={submit} className="mx-auto w-full max-w-md space-y-4 rounded-lg bg-white p-6 shadow"><PortalControls {...prefs}/><h1 className="text-2xl font-semibold">{t.register}</h1>
 {error&&<p role="alert" className="rounded bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}
 {field("nom",t.name)}{field("email",t.email,"email")}{field("numeroInscription",t.number,"text",50)}{field("password",t.password,"password",72)}
 <label className="block">{t.level}<select className="mt-1 w-full rounded border p-2" value={f.niveau} onChange={set("niveau")}><option>Licence</option><option>Master</option></select></label>
 <label className="block">{t.department}<select required className="mt-1 w-full rounded border p-2" value={f.departmentId} onChange={set("departmentId")}><option value="">{t.choose}</option>{depts.map(d=><option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}</select></label>
 <Button disabled={busy||!depts.length} className="w-full">{busy?t.wait:t.create}</Button><Link className="block text-center text-teal-700" to="/login">{t.login}</Link></form>;
}
