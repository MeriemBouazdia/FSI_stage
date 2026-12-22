"use client";
import { useEffect,useState } from "react";
import { Search,Send } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function SelectStudentsPage(){
 const [students,setStudents]=useState<any[]>([]);
 const [selected,setSelected]=useState<number[]>([]);
 const [search,setSearch]=useState("");
 const [confirm,setConfirm]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 const load=async()=>{try{const r=await api.get("/encadreur/students",{params:{search}});setStudents(r.data.students)}catch(e:any){setError(e.response?.data?.message||"Unable to load students")}};
 useEffect(()=>{load()},[]);
 const send=async()=>{setError("");try{const r=await api.post("/encadreur/transmissions",{studentIds:selected});setMessage(`${r.data.transmission.studentCount} students transmitted on ${new Date(r.data.transmission.sent_at).toLocaleString()}`);setSelected([]);setConfirm(false)}catch(e:any){setError(e.response?.data?.message||"Transmission failed");setConfirm(false)}};
 return <DashboardShell><div className="mb-6"><p className="text-sm text-slate-500">Prepare a transmission</p><h1 className="mt-1 text-3xl font-semibold">Select Students</h1></div>
 {message&&<div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}
 {error&&<div className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
 <div className="mb-4 flex items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50 p-4"><p className="font-medium text-indigo-900"><span className="text-2xl">{selected.length}</span> selected</p><button disabled={!selected.length} onClick={()=>setConfirm(true)} className="flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white disabled:opacity-40"><Send size={17}/>Review & Send</button></div>
 <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6"><div className="relative mb-5"><Search className="absolute left-3 top-3 text-slate-400" size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&load()} placeholder="Search students" className="h-11 w-full rounded-xl border border-slate-200 pl-10 pr-3 outline-none focus:border-indigo-500"/></div><div className="divide-y divide-slate-100">{students.map(s=>{const checked=selected.includes(s.student_id);return <label key={s.student_id} className="flex cursor-pointer items-center gap-4 py-4"><input type="checkbox" checked={checked} onChange={()=>setSelected(checked?selected.filter(id=>id!==s.student_id):[...selected,s.student_id])} className="h-5 w-5 accent-indigo-600"/><div className="flex-1"><p className="font-medium">{s.full_name}</p><p className="text-xs text-slate-500">{s.student_number} • {s.project_title||"No project"}</p></div></label>})}{!students.length&&<p className="py-12 text-center text-sm text-slate-500">No students available.</p>}</div></div>
 {confirm&&<div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-semibold">Confirm transmission</h2><p className="mt-2 text-sm text-slate-500">Send {selected.length} selected student(s) to the Administrator?</p><div className="mt-5 max-h-48 overflow-y-auto rounded-xl bg-slate-50 p-3">{students.filter(s=>selected.includes(s.student_id)).map(s=><div key={s.student_id} className="flex items-center justify-between py-2 text-sm"><span>{s.full_name}</span><button onClick={()=>setSelected(selected.filter(id=>id!==s.student_id))} className="text-xs font-semibold text-red-600">Remove</button></div>)}</div><div className="mt-6 flex justify-end gap-3"><button onClick={()=>setConfirm(false)} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold">Cancel</button><button onClick={send} disabled={!selected.length} className="h-10 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white">Confirm & Send</button></div></div></div>}
 </DashboardShell>
}
