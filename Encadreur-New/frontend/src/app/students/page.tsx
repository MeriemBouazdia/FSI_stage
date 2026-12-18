"use client";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function StudentsPage() {
  const [students,setStudents]=useState<any[]>([]);
  const [search,setSearch]=useState("");
  const [speciality,setSpeciality]=useState("");
  const [selected,setSelected]=useState<any|null>(null);
  const [error,setError]=useState("");
  const load=async()=>{try{const r=await api.get("/encadreur/students",{params:{search,speciality}});setStudents(r.data.students)}catch(e:any){setError(e.response?.data?.message||"Unable to load students")}};
  useEffect(()=>{load()},[]);
  return <DashboardShell><div className="mb-6"><p className="text-sm text-slate-500">Supervised students</p><h1 className="mt-1 text-3xl font-semibold">Students</h1></div>
  {error&&<div className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
  <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6"><div className="mb-5 flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&load()} placeholder="Search name, number or email" className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 outline-none focus:border-indigo-500"/></div><input value={speciality} onChange={e=>setSpeciality(e.target.value)} onKeyDown={e=>e.key==="Enter"&&load()} placeholder="Filter by speciality" className="h-11 rounded-xl border border-slate-200 px-3 sm:w-52 outline-none focus:border-indigo-500"/><button onClick={load} className="h-11 rounded-xl bg-slate-950 px-5 text-sm font-semibold text-white">Search</button></div>
  <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left"><thead className="border-b border-slate-200 text-xs uppercase text-slate-500"><tr><th className="py-3">Student</th><th>Number</th><th>Speciality</th><th>Academic year</th><th>Project</th><th></th></tr></thead><tbody>{students.map(s=><tr key={s.student_id} className="border-b border-slate-100 last:border-0"><td className="py-4"><p className="font-medium">{s.full_name}</p><p className="text-xs text-slate-500">{s.email}</p></td><td>{s.student_number}</td><td>{s.department_name||"—"}</td><td>{s.academic_year||"—"}</td><td>{s.project_title||"Not assigned"}</td><td><button onClick={()=>setSelected(s)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold hover:border-indigo-300">Details</button></td></tr>)}</tbody></table>{!students.length&&<p className="py-12 text-center text-sm text-slate-500">No supervised students found.</p>}</div></div>
  {selected&&<div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><h2 className="text-xl font-semibold">Student details</h2><button onClick={()=>setSelected(null)} className="text-sm font-semibold text-slate-500">Close</button></div><dl className="mt-5 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Full name</dt><dd className="mt-1 font-medium">{selected.full_name}</dd></div><div><dt className="text-xs text-slate-500">Student number</dt><dd className="mt-1 font-medium">{selected.student_number}</dd></div><div><dt className="text-xs text-slate-500">Email</dt><dd className="mt-1 break-all">{selected.email}</dd></div><div><dt className="text-xs text-slate-500">Speciality</dt><dd className="mt-1">{selected.department_name||"—"}</dd></div><div><dt className="text-xs text-slate-500">Academic year</dt><dd className="mt-1">{selected.academic_year||"—"}</dd></div><div><dt className="text-xs text-slate-500">Project</dt><dd className="mt-1">{selected.project_title||"Not assigned"}</dd></div></dl>{selected.project_description&&<p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{selected.project_description}</p>}</div></div>}
  </DashboardShell>;
}
