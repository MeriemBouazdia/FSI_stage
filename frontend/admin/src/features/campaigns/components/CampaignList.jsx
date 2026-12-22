import Button from "../../../components/common/Button";

export default function CampaignList({ items, onToggle }) {
  return (
    <ul className="space-y-2">
      {items.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-4 shadow-sm">
          <span>
            <span className="font-medium">{c.nom}</span>
            <span className="ml-2 text-sm text-slate-500">{c.debut} → {c.fin}</span>
          </span>
          <span className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-sm ${c.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{c.active ? "Active" : "Clôturée"}</span>
            <Button variant="outline" onClick={() => onToggle(c)}>{c.active ? "Clôturer" : "Rouvrir"}</Button>
          </span>
        </li>
      ))}
    </ul>
  );
}
