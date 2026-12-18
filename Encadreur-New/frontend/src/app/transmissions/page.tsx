"use client";
import { useEffect,useState } from "react";
import { Eye } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { api } from "@/lib/api";

export default function TransmissionsPage(){
 const [items,setItems]=useState<any[]>([]);
 const [details,setDetails]=useState<any|null>(null);
 useEffect(()=>{api.get("/encadreur/transmissions").then(r=>setItems(r.data.transmissions)).catch(()=>setItems([]))},[]);
 return <DashboardShell><div className="mb-6"><p className="text-sm text-slate-500">Sent student lists</p><h1 className="mt-1 text-3xl font-semibold">Transmissions</h1></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><table className="w-full text-left"><thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Reference</th><th>Date & time</th><th>Students</th><th>Status</th><th></th></tr></thead><tbody>{items.map(t=><tr key={t.transmission_id} className="border-b border-slate-100 last:border-0"><td className="p-4 font-medium">TR-{String(t.transmission_id).padStart(4,"0")}</td><td>{new Date(t.sent_at).toLocaleString()}</td><td>{t.student_count}</td><td><span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">{t.status}</span></td><td><button onClick={()=>setDetails(t)} className="flex items-center gap-2 text-sm font-semibold text-indigo-600"><Eye size={16}/>Details</button></td></tr>)}</tbody></table>{!items.length&&<p className="py-12 text-center text-sm text-slate-500">No transmissions found.</p>}</div>
 {details&&<div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4"><div className="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6"><div className="flex justify-between"><h2 className="text-xl font-semibold">Transmission TR-{String(details.transmission_id).padStart(4,"0")}</h2><button onClick={()=>setDetails(null)} className="text-slate-500">Close</button></div><p className="mt-1 text-sm text-slate-500">{new Date(details.sent_at).toLocaleString()}</p><div className="mt-5 divide-y divide-slate-100">{details.students.map((s:any)=><div key={s.studentId} className="py-3"><p className="font-medium">{s.fullName}</p><p className="text-xs text-slate-500">{s.studentNumber} • {s.projectTitle||"No project"}</p></div>)}</div></div></div>}</DashboardShell>;
}
