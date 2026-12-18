import { useState } from "react";
import { useAllApplications } from "../hooks/useApplications";
import ApplicationList from "../components/ApplicationList";
import PageState from "../../../components/common/PageState";

// Administrateur : toutes les candidatures et leur état
export default function AdminApplicationsPage() {
  const { data, loading, error } = useAllApplications();
  const [statut, setStatut] = useState("");
  const apps = (data || []).filter((a) => !statut || a.statut === statut);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Candidatures</h1>
      <select aria-label="Filtrer par état" value={statut} onChange={(e) => setStatut(e.target.value)} className="rounded border p-2">
        <option value="">Tous les états</option>
        <option value="en_attente">En attente</option>
        <option value="acceptee">Acceptées</option>
        <option value="refusee">Refusées</option>
      </select>
      <PageState loading={loading} error={error} empty={!apps.length} emptyText="Aucune candidature.">
        <ApplicationList apps={apps} showStudent />
      </PageState>
    </div>
  );
}
