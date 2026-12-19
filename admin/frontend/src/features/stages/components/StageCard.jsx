import { Link } from "react-router-dom";
import Button from "../../../components/common/Button";

const LINK = "rounded border px-3 py-1.5 text-sm hover:bg-slate-50";

export default function StageCard({ stage, role, onDelete, onToggle }) {
  const open = stage.etat === "ouverte";
  return (
    <li className="rounded-lg bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{stage.titre}</h2>
        <span className={`rounded-full px-2 py-0.5 text-xs ${open ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>{open ? "Ouverte" : "Clôturée"}</span>
      </div>
      <p className="text-sm text-slate-600">{stage.domaine} · {stage.type} · {stage.duree} · {stage.places} place(s)</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link to={`/stages/${stage.id}`} className={LINK}>Voir le détail</Link>
        {["admin","responsable"].includes(role) && <Link to={`/stages/${stage.id}/edit`} className={LINK}>Modifier</Link>}
        {["admin","responsable"].includes(role) && (
          <Button variant="outline" onClick={() => onToggle(stage)}>{open ? "Clôturer" : "Rouvrir"}</Button>
        )}
        {["admin","responsable"].includes(role) && <Button variant="danger" onClick={() => onDelete(stage)}>Annuler l’offre</Button>}
      </div>
    </li>
  );
}
