"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, FolderKanban, Send, UserCheck, ArrowRight } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function DashboardPage() {
  const [data,setData] = useState<any>(null);
  const [error,setError] = useState("");
  useEffect(() => { api.get("/encadreur/dashboard").then(r=>setData(r.data)).catch(e=>setError(e.response?.data?.message||"Unable to load dashboard")); }, []);
  const cards = data ? [
    {label:"Students under supervision",value:data.totalStudents,icon:Users,color:"bg-indigo-50 text-indigo-600"},
    {label:"Associated projects",value:data.totalProjects,icon:FolderKanban,color:"bg-sky-50 text-sky-600"},
    {label:"Selected for internship",value:data.selectedForInternship,icon:UserCheck,color:"bg-amber-50 text-amber-600"},
    {label:"Transmissions sent",value:data.totalTransmissions,icon:Send,color:"bg-emerald-50 text-emerald-600"},
  ] : [];
  return <DashboardShell><div className="mb-8"><p className="text-sm text-slate-500">Encadreur Dashboard</p><h1 className="mt-1 text-3xl font-semibold">Good morning</h1></div>{error&&<div className="mb-6 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((card)=>{const Icon=card.icon;return <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className={`grid h-11 w-11 place-items-center rounded-xl ${card.color}`}><Icon size={21}/></div><p className="mt-5 text-3xl font-semibold">{card.value}</p><p className="mt-1 text-sm text-slate-500">{card.label}</p></div>})}</div>
    <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]"><section className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Recent transmissions</h2><Link href="/transmissions" className="text-sm font-medium text-indigo-600">View all</Link></div><div className="mt-5 space-y-3">{data?.recentTransmissions?.length?data.recentTransmissions.map((t:any)=><div key={t.transmission_id} className="flex items-center justify-between rounded-xl bg-slate-50 p-4"><div><p className="font-medium">Transmission #{t.transmission_id}</p><p className="text-xs text-slate-500">{new Date(t.sent_at).toLocaleString()} • {t.student_count} students</p></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">{t.status}</span></div>):<p className="py-8 text-center text-sm text-slate-500">No transmissions yet.</p>}</div></section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="font-semibold">Quick actions</h2><div className="mt-5 space-y-3"><Link href="/select-students" className="flex items-center justify-between rounded-xl border border-slate-200 p-4 hover:border-indigo-300"><span className="flex items-center gap-3"><UserCheck size={18} className="text-indigo-600"/>Select students</span><ArrowRight size={17}/></Link><Link href="/students" className="flex items-center justify-between rounded-xl border border-slate-200 p-4 hover:border-indigo-300"><span className="flex items-center gap-3"><Users size={18} className="text-sky-600"/>View students</span><ArrowRight size={17}/></Link></div></section></div>
  </DashboardShell>;
}
