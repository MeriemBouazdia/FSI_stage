// Diagramme à barres horizontal simple (sans bibliothèque)
export default function BarChart({ title, data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <section className="rounded-lg bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {!data.length && <p className="text-sm text-slate-500">Aucune donnée.</p>}
      <ul className="space-y-2">
        {data.map((d) => (
          <li key={d.label} className="text-sm">
            <div className="mb-1 flex justify-between"><span>{d.label}</span><span>{d.value}</span></div>
            <div className="h-2 rounded bg-slate-200"><div className="h-2 rounded bg-brand" style={{ width: `${(d.value / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
