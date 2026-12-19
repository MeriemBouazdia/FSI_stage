"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, FolderKanban, UserCheck, Send,
  ClipboardCheck, LogOut, Menu, X, GraduationCap,
} from "lucide-react";
import { useEffect, useState } from "react";
import {getSession,goToWorkspace,goToLogin,logout as endSession} from "../../../../shared/auth-client.mjs";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: Users },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/select-students", label: "Select Students", icon: UserCheck },
  { href: "/transmissions", label: "Transmissions", icon: Send },
  { href: "/follow-up", label: "Follow-up", icon: ClipboardCheck },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Encadreur");

  const [ready,setReady]=useState(false);
  const [lang,setLang]=useState("en"),[dark,setDark]=useState(false);
  const labels:Record<string,string[]>={
   en:["Dashboard","Students","Projects","Select Students","Transmissions","Follow-up","Logout"],
   fr:["Tableau de bord","Étudiants","Projets","Sélection","Transmissions","Suivi","Déconnexion"],
   ar:["لوحة التحكم","الطلبة","المشاريع","اختيار الطلبة","الإرسال","المتابعة","خروج"]
  };
  useEffect(()=>{if(!ready)return;localStorage.setItem("appLang",lang);localStorage.setItem("appDarkMode",String(dark));document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";document.documentElement.dataset.theme=dark?"dark":"light";},[lang,dark,ready]);
  useEffect(()=>{
    let active=true;
    getSession().then(user=>{
      if(!active)return;
      if(user.dbRole!=="SUPERVISOR")return goToWorkspace(user);
      setName(user.nom);setReady(true);
      const preference=localStorage.getItem("appLang")||"en";setLang(["fr","ar","en"].includes(preference)?preference:"en");setDark(localStorage.getItem("appDarkMode")==="true");
    }).catch(goToLogin);
    return ()=>{active=false};
  },[]);
  const logout=async()=>{try{await endSession();goToLogin();}catch{window.alert("Unable to sign out. Try again.");}};
  if(!ready)return <p role="status" className="p-6">Checking session…</p>;

  return (
    <div className="min-h-screen bg-slate-50">
      {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 start-0 z-40 w-64 bg-slate-950 text-white transition-transform ${open ? "translate-x-0" : lang==="ar"?"translate-x-full":"-translate-x-full"} lg:translate-x-0`}>
        <div className="flex h-20 items-center gap-3 px-6 border-b border-white/10">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500"><GraduationCap size={22} /></div>
          <div><p className="font-semibold">Gestion des Stages</p><p className="text-xs text-slate-400">Encadreur Portal</p></div>
        </div>
        <nav className="space-y-1 p-4">
          {items.map((item,index) => {
            const Icon = item.icon;
            const active = pathname.replace(/\/$/,"") === item.href;
            return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${active ? "bg-indigo-500 text-white shadow-lg shadow-indigo-950/30" : "text-slate-300 hover:bg-white/7 hover:text-white"}`}><Icon size={18}/>{labels[lang][index]}</Link>;
          })}
        <a href="/supervision/reports" className="block rounded-xl px-4 py-3 text-sm">Rapports / Reports</a><a href="/supervision/students" className="block rounded-xl px-4 py-3 text-sm">Évaluations / Evaluations</a></nav>
        <button onClick={logout} className="absolute bottom-5 left-4 right-4 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-red-500/10 hover:text-red-300"><LogOut size={18}/>{labels[lang][6]}</button>
      </aside>
      <div className="lg:ps-64">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
          <p className="hidden text-sm text-slate-500 sm:block">University Internship Management</p>
          <div className="flex items-center gap-3"><select aria-label="Language" value={lang} onChange={e=>setLang(e.target.value)}><option value="en">EN</option><option value="fr">FR</option><option value="ar">AR</option></select><button aria-label="Theme" onClick={()=>setDark(v=>!v)}>{dark?"☀":"☾"}</button><div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 font-semibold text-indigo-700">{name.charAt(0)}</div><div className="hidden sm:block"><p className="text-sm font-semibold">{name}</p><p className="text-xs text-slate-500">Encadreur</p></div></div>
        </header>
        <main className="p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
