import { useState } from "react";
import useFetch from "../../../hooks/useFetch";
import Button from "../../../components/common/Button";
import PageState from "../../../components/common/PageState";
import { useAuth } from "../../../context/AuthContext";
import { operationsService } from "../../documents/services/operationsService";

export default function InternshipRequestsPage() {
  const { user } = useAuth();
  const supervisor = user?.role === "encadrant";
  const requests=useFetch(()=>operationsService.requests(),[]);
  const [message,setMessage]=useState("");
  const [statusById,setStatusById]=useState({});
  const update=async(r)=>{
    try{await operationsService.updateRequestStatus(r.id,statusById[r.id]||r.status,r.admin_comment||"");requests.reload();setMessage("Statut mis à jour.");}
    catch(err){setMessage(err.response?.data?.message||"Impossible de mettre à jour.");}
  };
  const labels={pending:"En attente",processing:"En cours",processed:"Traité",rejected:"Rejeté"};
  return <div className="space-y-5"><header><p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">StagePro · Administration</p><h1 className="mt-1 text-3xl font-bold">Demandes de stages</h1><p className="mt-2 text-sm text-slate-600">Listes soumises par les encadrants et étudiants concernés.</p></header>{message&&<p role="status" className="rounded-lg bg-indigo-50 p-3 text-sm">{message}</p>}
    <PageState loading={requests.loading} error={requests.error} empty={!requests.data?.length} emptyText="Aucune demande soumise."><div className="space-y-3">{(requests.data||[]).map(r=><article key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-bold">{r.supervisor_name}</h2><p className="text-sm text-slate-500">{r.supervisor_email} · {new Date(r.submitted_at).toLocaleString("fr-FR")}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-sm">{labels[r.status]||r.status}</span></div><ul className="mt-4 grid gap-2 md:grid-cols-2">{(r.students||[]).map(s=><li key={s.id} className="rounded-lg bg-slate-50 p-3 text-sm"><b>{s.name}</b><br/><span className="text-slate-500">{s.matricule||"Sans matricule"} · {s.level||"—"} · {s.specialty||"—"}</span></li>)}</ul>{!supervisor&&<div className="mt-4 flex flex-wrap items-center gap-2"><select value={statusById[r.id]||r.status} onChange={e=>setStatusById({...statusById,[r.id]:e.target.value})} className="rounded-lg border p-2 text-sm"><option value="pending">En attente</option><option value="processing">En cours</option><option value="processed">Traité</option><option value="rejected">Rejeté</option></select><Button onClick={()=>update(r)}>Mettre à jour</Button></div>}</article>)}</div></PageState>
  </div>;
}
