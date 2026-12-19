import { useEffect, useState } from "react";
import { http } from "../../../admin/frontend/src/services/api";
import PageState from "../../../admin/frontend/src/components/common/PageState";
export default function ResponsableDashboard() {
  const [data,setData]=useState(null), [error,setError]=useState("");
  useEffect(()=>{ let active=true; http.get("/responsable/dashboard").then(r=>{if(active)setData(r.data)}).catch(()=>{if(active)setError("Impossible de charger les indicateurs.")}); return ()=>{active=false}; },[]);
  const labels={students:"Étudiants actifs",supervisors:"Encadrants actifs",internships:"Stages",transmissions:"Transmissions"};
  return <section className="space-y-6"><h1 className="text-3xl font-bold">Espace Responsable</h1><p>Coordination des stages, publication des offres et gestion des candidatures.</p><div className="flex gap-3"><a className="rounded bg-teal-700 px-4 py-2 text-white" href="/stages">Offres de stage</a><a className="rounded bg-teal-700 px-4 py-2 text-white" href="/applications/all">Candidatures</a></div><PageState loading={!data&&!error} error={error}><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{data&&Object.entries(labels).map(([k,label])=><article key={k} className="rounded-xl bg-white p-6 shadow"><p>{label}</p><strong className="text-3xl">{data[k]}</strong></article>)}</div>{data&&<div className="rounded-xl bg-white p-6"><h2 className="font-semibold">Transmissions par statut</h2><ul className="mt-3 space-y-2">{data.statuses.map(s=><li key={s.status}>{s.status} : {s.count}</li>)}</ul></div>}</PageState></section>;
}
