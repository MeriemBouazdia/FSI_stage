import {applicationService} from "../services/applicationService";
import Button from "../../../components/common/Button";
import { useState } from "react";
import { useAllApplications } from "../hooks/useApplications";
import ApplicationList from "../components/ApplicationList";
import PageState from "../../../components/common/PageState";

// Administrateur : toutes les candidatures et leur état
export default function AdminApplicationsPage() {
  const { data, loading, error,reload } = useAllApplications();
  const [actionError,setActionError]=useState("");
  const decide=async(a,status)=>{try{await applicationService.decide(a,status);reload()}catch(e){setActionError(e.response?.data?.message||e.message)}};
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
        {actionError&&<p role="alert">{actionError}</p>}<ApplicationList apps={apps} showStudent renderActions={a=>a.statut==="en_attente"&&<><Button onClick={()=>decide(a,"acceptee")}>Accepter</Button><Button variant="outline" onClick={()=>decide(a,"refusee")}>Refuser</Button></>}/>
      </PageState>
    </div>
  );
}
