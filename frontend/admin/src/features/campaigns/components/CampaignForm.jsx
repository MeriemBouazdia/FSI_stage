import { useState } from "react";
import Button from "../../../components/common/Button";

export default function CampaignForm({ onSubmit }) {
  const [f, setF] = useState({ nom: "", debut: "", fin: "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.nom.trim() || !f.debut || !f.fin) return setErr("Tous les champs sont obligatoires.");
    if (f.fin < f.debut) return setErr("La date de fin doit être après la date de début.");
    setErr("");
    await onSubmit(f);
    setF({ nom: "", debut: "", fin: "" });
  };

  const input = "mt-1 block rounded border p-2";
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow-sm">
      {err && <p role="alert" className="w-full text-sm text-rose-700">{err}</p>}
      <label className="text-sm">Nom<input className={input} value={f.nom} onChange={set("nom")} /></label>
      <label className="text-sm">Début<input type="date" className={input} value={f.debut} onChange={set("debut")} /></label>
      <label className="text-sm">Fin<input type="date" className={input} value={f.fin} onChange={set("fin")} /></label>
      <Button>Créer la période</Button>
    </form>
  );
}
