"use client";
import { useEffect,useState } from "react";
import { FolderKanban,Users } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function ProjectsPage(){
 const [projects,setProjects]=useState<any[]>([]);
 const [selected,setSelected]=useState<any|null>(null);
 useEffect(()=>{api.get("/encadreur/projects").then(r=>setProjects(r.data.projects)).catch(()=>setProjects([]))},[]);
 return <DashboardShell><div className="mb-6"><p className="text-sm text-slate-500">Research and academic work</p><h1 className="mt-1 text-3xl font-semibold">Projects</h1></div><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{projects.map(p=><article key={p.project_id} className="rounded-2xl border border-slate-200 bg-white p-6"><div className="grid h-11 w-11 place-items-center rounded-xl bg-sky-50 text-sky-600"><FolderKanban size={21}/></div><h2 className="mt-5 font-semibold">{p.title}</h2><p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">{p.description||"No description provided."}</p><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="flex items-center gap-2 text-sm text-slate-600"><Users size={16}/>{p.student_count} associated student(s)</span><button onClick={()=>setSelected(p)} className="text-sm font-semibold text-indigo-600">Details</button></div></article>)}</div>{!projects.length&&<div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">No associated projects found.</div>}
 {selected&&<div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><h2 className="text-xl font-semibold">{selected.title}</h2><button onClick={()=>setSelected(null)} className="text-sm font-semibold text-slate-500">Close</button></div><p className="mt-3 text-sm leading-6 text-slate-600">{selected.description||"No description provided."}</p><h3 className="mt-5 text-sm font-semibold">Associated students</h3><div className="mt-2 divide-y divide-slate-100">{selected.students.map((s:any)=><div key={s.studentId} className="py-3"><p className="font-medium">{s.fullName}</p><p className="text-xs text-slate-500">{s.studentNumber}</p></div>)}</div></div></div>}
 </DashboardShell>;
}
