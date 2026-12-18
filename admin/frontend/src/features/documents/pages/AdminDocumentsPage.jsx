import { useState } from "react";
import useFetch from "../../../hooks/useFetch";
import Button from "../../../components/common/Button";
import PageState from "../../../components/common/PageState";
import StatusBadge from "../../../components/common/StatusBadge";
import VerificationStatus from "../components/VerificationStatus";
import { DOCUMENT_TYPES, documentService } from "../services/documentService";

export default function AdminDocumentsPage() {
  const { data, loading, error, reload } = useFetch(documentService.all, []);
  const [filter, setFilter] = useState("tous");
  const [search, setSearch] = useState("");
  const [comments, setComments] = useState({});
  const [busy, setBusy] = useState(null);
  const [downloadError, setDownloadError] = useState("");
  const allRows = data || [];
  const rows = allRows.filter((d) => (filter === "tous" || d.statut === filter) &&
    `${d.etudiant?.nom || d.etudiant || ""} ${d.etudiantEmail || ""} ${d.nomFichier || ""} ${d.code || ""}`.toLowerCase().includes(search.toLowerCase()));
  const pendingCount = allRows.filter(d => d.statut === "en_attente").length;
  const acceptedCount = allRows.filter(d => d.statut === "acceptee").length;
  const correctionCount = allRows.filter(d => d.statut === "refusee").length;
  const review = async (doc, statut) => { setBusy(doc.id); try { await documentService.review(doc.id, statut, comments[doc.id] || ""); reload(); } finally { setBusy(null); } };
  return <div className="space-y-5">
    <header><p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">StagePro · Administration</p><h1 className="mt-1 text-3xl font-bold">Dossiers des étudiants</h1><p className="mt-2 text-sm text-slate-600">Contrôlez les documents déposés, validez-les ou demandez une correction.</p></header>
    <div className="grid gap-3 sm:grid-cols-3">
      {[["À examiner",pendingCount,"bg-amber-50 text-amber-800"],["Validés",acceptedCount,"bg-emerald-50 text-emerald-800"],["À corriger",correctionCount,"bg-rose-50 text-rose-800"]].map(([label,value,style])=><div key={label} className={`rounded-2xl p-4 ${style}`}><p className="text-sm font-medium">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>)}
    </div>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher un étudiant, e-mail ou fichier…" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm sm:max-w-md"/>
      <div className="flex flex-wrap gap-2">{[["tous","Tous"],["en_attente","En attente"],["acceptee","Validés"],["refusee","À corriger"]].map(([v,l]) => <button key={v} onClick={() => setFilter(v)} className={`rounded-full px-4 py-2 text-sm ${filter === v ? "bg-indigo-700 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}>{l}</button>)}</div>
    </div>
    {downloadError && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{downloadError}</p>}
    <PageState loading={loading} error={error} empty={!rows.length} emptyText="Aucun document dans cette catégorie.">
      <div className="space-y-3">{rows.map((doc) => <article key={doc.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">{typeof doc.etudiant === "string" ? doc.etudiant : doc.etudiant?.nom || `Étudiant #${doc.etudiantId}`}</h2><p className="text-sm text-slate-500">{doc.etudiant?.email || doc.etudiantEmail || ""} · {doc.etudiant?.niveau || doc.niveau || "Niveau non précisé"}</p><p className="mt-2 text-sm font-semibold">{DOCUMENT_TYPES.find((x) => x.code === doc.code)?.label || doc.code}</p><p className="text-sm text-slate-600">Fichier : {doc.nomFichier}</p><p className="mt-1 text-xs text-slate-500">Déposé le : {doc.dateDepot ? new Date(doc.dateDepot).toLocaleString("fr-FR") : "Date non disponible"} · Type : {doc.nomFichier?.split(".").pop()?.toUpperCase() || "—"}</p><div className="mt-2 space-y-1"><VerificationStatus status={doc.verificationStatus} />{doc.verificationDetails && <p className="text-xs text-slate-600">{doc.verificationDetails}</p>}</div></div><StatusBadge statut={doc.statut} /></div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row"><Button variant="outline" onClick={async () => { try { setDownloadError(""); await documentService.download(doc); } catch (e) { setDownloadError(e.message); } }}>Télécharger le fichier</Button><input value={comments[doc.id] ?? doc.commentaire ?? ""} onChange={(e) => setComments((x) => ({ ...x, [doc.id]: e.target.value }))} placeholder="Remarque / motif de correction" className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 text-sm" /><Button disabled={busy === doc.id} onClick={() => review(doc, "acceptee")}>Valider</Button><Button variant="outline" disabled={busy === doc.id} onClick={() => review(doc, "refusee")}>Demander correction</Button></div>
      </article>)}</div>
    </PageState>
  </div>;
}
