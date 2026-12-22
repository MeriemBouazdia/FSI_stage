import { useGlobalStats } from "../hooks/useStatistics";
import BarChart from "../components/BarChart";
import PageState from "../../../components/common/PageState";

export default function StatisticsPage() {
  const { data, loading, error } = useGlobalStats();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Statistiques générales</h1>
      <PageState loading={loading} error={error}>
        {data && (
          <>
            <div className="grid gap-4 lg:grid-cols-3">
              <BarChart title="Offres par domaine" data={data.parDomaine} />
              <BarChart title="Candidatures par état" data={data.parStatut} />
              <BarChart title="Utilisateurs par rôle" data={data.parRole} />
            </div>
          </>
        )}
      </PageState>
    </div>
  );
}
