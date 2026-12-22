import { useMemo, useState } from "react";
import { Download, FileText } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import Button from "../../../components/common/Button";
import PageState from "../../../components/common/PageState";
import StatusBadge from "../../../components/common/StatusBadge";
import VerificationStatus from "../components/VerificationStatus";
import useFetch from "../../../hooks/useFetch";
import { getApiError } from "../../../services/api";
import { DOCUMENT_TYPES, documentService, templateFor } from "../services/documentService";
import { requiredDocumentService } from "../services/requiredDocumentService";

export default function StudentDocumentsPage() {
  const { user } = useAuth();
  const level = user.niveau || "Licence";
  const submissions = useFetch(() => documentService.forStudent(user.id), [user.id]);
  const templates = useFetch(requiredDocumentService.list, []);
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [templateError, setTemplateError] = useState("");
  const documents = useMemo(() => DOCUMENT_TYPES.filter((doc) => doc.levels.includes(level)), [level]);
  const uploaded = submissions.data || [];
  const activeTemplates = templates.data || [];
  const count = uploaded.filter((doc) => doc.statut === "acceptee").length;

  const downloadTemplate = async (doc) => {
    setTemplateError("");
    try {
      await requiredDocumentService.download(doc);
    } catch (error) {
      setTemplateError(getApiError(error, "Impossible de télécharger ce modèle."));
    }
  };

  const submit = async (code) => {
    if (!files[code]) return setMessage("Choisissez d'abord le fichier à déposer.");
    const file = files[code];
    if (file.size === 0) return setMessage("Le fichier est vide.");
    if (!/\.(pdf|doc|docx)$/i.test(file.name)) return setMessage("Formats autorisés : PDF, DOC ou DOCX.");
    if (file.size > 10 * 1024 * 1024) return setMessage("Le fichier ne doit pas dépasser 10 Mo.");
    setBusy(code);
    setMessage("");
    try {
      await documentService.upload(user, code, file);
      setFiles((current) => ({ ...current, [code]: null }));
      setMessage("Document envoyé avec succès.");
      submissions.reload();
    } catch {
      setMessage("Échec du dépôt. Réessayez.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="rounded-3xl bg-gradient-to-r from-slate-950 to-indigo-800 p-7 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">StagePro · Espace étudiant</p>
        <h1 className="mt-2 text-3xl font-bold">Mes documents à fournir</h1>
        <p className="mt-2 max-w-2xl text-sm text-indigo-100">Retrouvez les documents publiés par l'administration, leurs consignes et leurs modèles à télécharger.</p>
      </header>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Documents publiés</h2>
          <p className="mt-1 text-sm text-slate-600">Le téléchargement d'un modèle ne le dépose pas et ne le valide pas.</p>
        </div>
        {templateError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{templateError}</p>}
        <PageState loading={templates.loading} error={templates.error} empty={!activeTemplates.length} emptyText="Aucun document actif n'a été publié pour le moment.">
          <div className="grid gap-4 md:grid-cols-2">
            {activeTemplates.map((doc) => (
              <article key={doc.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><FileText aria-hidden="true" className="h-5 w-5" /></span>
                    <div className="min-w-0"><h3 className="font-bold text-slate-900">{doc.documentName}</h3><p className="mt-1 text-xs font-medium text-indigo-700">{doc.category}</p></div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${doc.isRequired ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600"}`}>{doc.isRequired ? "Obligatoire" : "Facultatif"}</span>
                </div>
                {doc.description && <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">{doc.description}</p>}
                <Button onClick={() => downloadTemplate(doc)} className="mt-4 inline-flex items-center gap-2"><Download aria-hidden="true" className="h-4 w-4" /> Télécharger le modèle PDF</Button>
              </article>
            ))}
          </div>
        </PageState>
      </section>

      <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <summary className="cursor-pointer font-semibold text-slate-900">Dépôt et suivi de mes documents remplis</summary>
        <div className="mt-5 space-y-5">
          <div className="rounded-2xl bg-slate-50 p-5">
            <p className="text-sm text-slate-600">Niveau : <b>{level}</b> · Documents validés : <b>{count}/{documents.length}</b></p>
            <div className="mt-3 h-2 max-w-md overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${documents.length ? count / documents.length * 100 : 0}%` }} /></div>
          </div>
          {message && <p role="status" className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{message}</p>}
          <PageState loading={submissions.loading} error={submissions.error}>
            <div className="grid gap-4 lg:grid-cols-2">
              {documents.map((doc, index) => {
                const record = uploaded.find((item) => item.code === doc.code);
                const template = templateFor(doc, level);
                return (
                  <section key={doc.code} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Document {index + 1}</p><h3 className="mt-1 font-bold text-slate-900">{doc.label}</h3></div><StatusBadge statut={record?.statut || "non_depose"} /></div>
                    <p className="mt-2 text-sm text-slate-600">{doc.description}</p>
                    {template && <a className="mt-3 inline-block text-sm font-semibold text-indigo-700 underline" href={template} download>↓ Télécharger le modèle Word</a>}
                    {record && <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm"><p><b>Fichier déposé :</b> {record.nomFichier}</p><p className="mt-1 text-slate-500">{record.dateDepot ? new Date(record.dateDepot).toLocaleDateString("fr-FR") : ""}</p>{record.commentaire && <p className="mt-2 text-rose-700"><b>Remarque :</b> {record.commentaire}</p>}</div>}
                    {record?.verificationStatus && <div className="mt-3 space-y-1"><VerificationStatus status={record.verificationStatus} />{record.verificationDetails && <p className="text-xs text-slate-600">{record.verificationDetails}</p>}</div>}
                    <div className="mt-4 space-y-2"><label className="block text-sm font-medium">{record ? "Remplacer le document" : "Déposer le document rempli"}<input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(event) => setFiles((current) => ({ ...current, [doc.code]: event.target.files?.[0] || null }))} className="mt-2 block w-full rounded-lg border border-slate-300 p-2 text-sm" /></label><Button disabled={!files[doc.code] || busy === doc.code} onClick={() => submit(doc.code)}>{busy === doc.code ? "Envoi…" : record ? "Envoyer une nouvelle version" : "Déposer"}</Button></div>
                  </section>
                );
              })}
            </div>
          </PageState>
          <p className="text-xs text-slate-500">Le dépôt numérique ne remplace pas les signatures ou cachets exigés sur les originaux.</p>
        </div>
      </details>
    </div>
  );
}
