import { Link } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { useSupervisorStudents } from "../hooks/useSupervision";
import { supervisionService } from "../services/supervisionService";
import ProgressBar from "../components/ProgressBar";
import PageState from "../../../components/common/PageState";
import { useState } from "react";
import { operationsService } from "../../documents/services/operationsService";

// Encadrant : étudiants affectés, avancement, accès à l'évaluation
export default function MyStudentsPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useSupervisorStudents(user.id);
  const [selected,setSelected]=useState([]);
  const [message,setMessage]=useState("");

  const setProgress = async (id, v) => { await supervisionService.setProgress(id, Number(v)); reload(); };
  const submitNeedsInternship=async()=>{
    if(!selected.length){setMessage("Sélectionnez au moins un étudiant.");return;}
    try{await operationsService.submitRequest(selected);setSelected([]);setMessage("Liste envoyée à l’administration.");}
    catch(err){setMessage(err.response?.data?.message||"Impossible d’envoyer la liste.");}
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Mes étudiants</h1>
      {message&&<p role="status" className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{message}</p>}
      <div className="flex justify-end"><button type="button" onClick={submitNeedsInternship} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Envoyer la liste des besoins</button></div>
      <PageState loading={loading} error={error} empty={data && !data.length} emptyText="Aucun étudiant ne vous est affecté pour le moment.">
        <ul className="space-y-2">
          {(data || []).map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm">
              <input type="checkbox" aria-label={`Sélectionner ${a.etudiant}`} checked={selected.includes(a.etudiantId)} onChange={e=>setSelected(s=>e.target.checked?[...s,a.etudiantId]:s.filter(id=>id!==a.etudiantId))} className="h-4 w-4"/>
              <span className="font-medium">{a.etudiant}</span>
              <ProgressBar value={a.progression} />
              <span className="flex items-center gap-2">
                <select aria-label="Avancement" value={a.progression} onChange={(e) => setProgress(a.id, e.target.value)} className="rounded border p-1">
                  {[0, 25, 50, 75, 100].map((v) => <option key={v} value={v}>{v} %</option>)}
                </select>
                <Link to={`/supervision/students/${a.etudiantId}`} className="rounded border px-3 py-1.5 text-sm hover:bg-slate-50">Détail</Link>
                <Link to={`/evaluations/${a.etudiantId}`} className="rounded border px-3 py-1.5 text-sm hover:bg-slate-50">Évaluer</Link>
              </span>
            </li>
          ))}
        </ul>
      </PageState>
    </div>
  );
}
