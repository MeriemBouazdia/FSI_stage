import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { MENUS } from "../utils/menus";
import { useDashboardStats } from "../features/statistics/hooks/useStatistics";
import StatCard from "../features/statistics/components/StatCard";
import PageState from "../components/common/PageState";
import AdminDashboard from "./AdminDashboard";

// Tableau de bord adapté au rôle : indicateurs + raccourcis
export default function Dashboard() {
  const { user } = useAuth();
  if (user?.role === "admin") return <AdminDashboard />;
  const { data, loading, error } = useDashboardStats(user);
  const links = MENUS[user.role].filter(([to]) => to !== "/dashboard");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Bonjour {user.nom}</h1>
      <PageState loading={loading} error={error}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(data || []).map(([label, value]) => <StatCard key={label} label={label} value={value} />)}
        </div>
      </PageState>
      <section>
        <h2 className="mb-2 font-semibold">Accès rapide</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {links.map(([to, label]) => (
            <li key={to}><Link to={to} className="block rounded-lg bg-white p-4 shadow-sm hover:bg-slate-50">{label}</Link></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
