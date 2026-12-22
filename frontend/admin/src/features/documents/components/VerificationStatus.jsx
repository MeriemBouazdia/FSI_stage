const LABELS = {
  found: ["Student found · Étudiant trouvé", "bg-emerald-100 text-emerald-800"],
  not_found: ["Student not found · Étudiant introuvable", "bg-amber-100 text-amber-800"],
  mismatch: ["Information mismatch · Informations incohérentes", "bg-rose-100 text-rose-800"],
  not_checked: ["Not checked · Non vérifié", "bg-slate-100 text-slate-700"],
};

export default function VerificationStatus({ status }) {
  const [label, style] = LABELS[status] || LABELS.not_checked;
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${style}`}>{label}</span>;
}
