import { Link, useParams } from "react-router-dom";
import { useStudentDetail } from "../hooks/useSupervision";
import ProgressBar from "../components/ProgressBar";
import ReportList from "../../reports/components/ReportList";
import StatusBadge from "../../../components/common/StatusBadge";
import PageState from "../../../components/common/PageState";

// Encadrant : informations du stage d'un étudiant
export default function StudentDetailPage() {
  const { etudiantId } = useParams();
  const { data, loading, error } = useStudentDetail(etudiantId);
  return (
    <PageState loading={loading} error={error} empty={!loading && !data?.etudiant} emptyText="Étudiant introuvable.">
      {data?.etudiant && (
        <div className="max-w-2xl space-y-5">
          <h1 className="text-2xl font-semibold">{data.etudiant.nom}</h1>
          <section className="space-y-2 rounded-lg bg-white p-5 shadow-sm">
            <p><span className="text-slate-500">E-mail :</span> {data.etudiant.email}</p>
            <p><span className="text-slate-500">Spécialité :</span> {data.etudiant.specialite || "Non renseignée"}</p>
            <p className="flex items-center gap-2"><span className="text-slate-500">Stage :</span> {data.stage ? <>{data.stage.titre} <StatusBadge statut={data.stage.statut} /></> : "Aucun stage accepté"}</p>
            {data.assignment && <ProgressBar value={data.assignment.progression} />}
          </section>
          <section>
            <h2 className="mb-2 font-semibold">Rapports déposés</h2>
            {data.reports.length ? <ReportList reports={data.reports} /> : <p className="text-slate-600">Aucun rapport déposé.</p>}
          </section>
          <p>
            Évaluation : {data.evaluation?.validee ? "validée" : data.evaluation ? "enregistrée, non validée" : "non réalisée"}.{" "}
            <Link to={`/evaluations/${etudiantId}`} className="text-brand underline">Évaluer</Link>
          </p>
        </div>
      )}
    </PageState>
  );
}
