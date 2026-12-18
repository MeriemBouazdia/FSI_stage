import { useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import useStages from "../hooks/useStages";
import { stageService } from "../services/stageService";
import StageList from "../components/StageList";
import Modal from "../../../components/common/Modal";
import PageState from "../../../components/common/PageState";

export default function StagesPage() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useStages();
  const [q, setQ] = useState("");
  const [domaine, setDomaine] = useState("");
  const [type, setType] = useState("");
  const [toDelete, setToDelete] = useState(null);

  const all = data || [];
  const stages = all.filter(
    (s) =>
      (user.role !== "etudiant" || s.etat === "ouverte") &&
      (!domaine || s.domaine === domaine) &&
      (!type || s.type === type) &&
      `${s.titre} ${s.domaine}`.toLowerCase().includes(q.toLowerCase())
  );

  const confirmDelete = async () => { await stageService.remove(toDelete.id); setToDelete(null); reload(); };
  const toggle = async (s) => { await stageService.toggleEtat(s.id); reload(); };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{user.role === "admin" ? "Gestion des offres de stage" : "Offres de stage"}</h1>
      <div className="flex flex-wrap gap-2">
        <input aria-label="Rechercher" placeholder="Rechercher un titre ou un domaine" value={q} onChange={(e) => setQ(e.target.value)} className="w-72 rounded border p-2" />
        <select aria-label="Domaine" value={domaine} onChange={(e) => setDomaine(e.target.value)} className="rounded border p-2">
          <option value="">Tous les domaines</option>
          {[...new Set(all.map((s) => s.domaine))].map((d) => <option key={d}>{d}</option>)}
        </select>
        <select aria-label="Type de stage" value={type} onChange={(e) => setType(e.target.value)} className="rounded border p-2">
          <option value="">Tous les types</option>
          {[...new Set(all.map((s) => s.type))].map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <PageState loading={loading} error={error} empty={!stages.length} emptyText="Aucune offre ne correspond à votre recherche.">
        <StageList stages={stages} role={user.role} onDelete={setToDelete} onToggle={toggle} />
      </PageState>
      <Modal open={!!toDelete} title="Supprimer l'offre" onClose={() => setToDelete(null)} onConfirm={confirmDelete} confirmLabel="Supprimer">
        Voulez-vous supprimer « {toDelete?.titre} » ? Cette action est définitive.
      </Modal>
    </div>
  );
}
