"use client";
import { useEffect,useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function FollowUpPage(){
 const [students,setStudents]=useState<any[]>([]);
 useEffect(()=>{api.get("/encadreur/follow-up").then(r=>setStudents(r.data.students)).catch(()=>setStudents([]))},[]);
 return <DashboardShell><div className="mb-6"><p className="text-sm text-slate-500">Student supervision</p><h1 className="mt-1 text-3xl font-semibold">Follow-up</h1></div><div className="mb-5 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-800">Internship document processing remains the responsibility of the Administrator. This page shows available supervision and internship progress information.</div><div className="grid gap-4 md:grid-cols-2">{students.map(s=><article key={s.student_id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-start justify-between"><div><h2 className="font-semibold">{s.full_name}</h2><p className="text-sm text-slate-500">{s.student_number} • {s.academic_year||"Academic year unavailable"}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium">Supervision</span></div><div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm"><p><span className="block text-xs text-slate-500">Project</span>{s.project_title||"Not assigned"}</p><p><span className="block text-xs text-slate-500">Internship status</span>{s.internship_status||"No internship assigned"}</p></div></article>)}</div>{!students.length&&<div className="rounded-2xl border border-slate-200 bg-white py-14 text-center text-sm text-slate-500">No students available for follow-up.</div>}</DashboardShell>;
}
