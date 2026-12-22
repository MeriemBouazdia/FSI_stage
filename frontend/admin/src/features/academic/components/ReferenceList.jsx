import { useState } from "react";
import Button from "../../../components/common/Button";

export default function ReferenceList({ title, items, onAdd, onRemove }) {
  const [nom, setNom] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (!nom.trim()) return;
    await onAdd(nom.trim());
    setNom("");
  };
  return (
    <section className="space-y-3 rounded-lg bg-white p-4 shadow-sm">
      <h2 className="font-semibold">{title}</h2>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i.id} className="flex items-center justify-between text-sm">
            {i.nom}
            {onRemove&&<Button variant="outline" onClick={() => onRemove(i)} aria-label={`Supprimer ${i.nom}`}>Supprimer</Button>}
          </li>
        ))}
        {!items.length && <li className="text-sm text-slate-500">Aucun élément.</li>}
      </ul>
      {onAdd&&<form onSubmit={submit} className="flex gap-2">
        <input value={nom} onChange={(e) => setNom(e.target.value)} aria-label={`Ajouter : ${title}`} placeholder="Nouveau nom" className="flex-1 rounded border p-2 text-sm" />
        <Button>Ajouter</Button>
      </form>}
    </section>
  );
}
