export default function StatCard({ label, value }) {
  return (
    <div className="rounded-lg bg-white p-4 shadow-sm">
      <p className="text-3xl font-semibold text-brand">{value}</p>
      <p className="text-sm text-slate-600">{label}</p>
    </div>
  );
}
