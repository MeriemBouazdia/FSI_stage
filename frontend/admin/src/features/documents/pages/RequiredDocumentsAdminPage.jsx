import { useEffect, useMemo, useState } from "react";
import { Download, Eye, FilePlus2, Pencil, Search, Trash2, X } from "lucide-react";
import Button from "../../../components/common/Button";
import PageState from "../../../components/common/PageState";
import useFetch from "../../../hooks/useFetch";
import { getApiError } from "../../../services/api";
import { requiredDocumentService } from "../services/requiredDocumentService";

const blankForm = {
  documentName: "",
  description: "",
  category: "",
  isRequired: true,
  isActive: true,
  file: null,
};

const formatDate = (value) => value
  ? new Date(value).toLocaleDateString("fr-FR")
  : "—";

export default function RequiredDocumentsAdminPage() {
  const { data, loading, error, reload } = useFetch(requiredDocumentService.list, []);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [formError, setFormError] = useState("");
  const [pageError, setPageError] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(null);

  useEffect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url);
  }, [preview]);

  const rows = useMemo(() => (data || []).filter((doc) =>
    `${doc.documentName} ${doc.category} ${doc.description}`.toLocaleLowerCase("fr")
      .includes(search.trim().toLocaleLowerCase("fr"))), [data, search]);

  const openForm = (doc = null) => {
    setEditing(doc);
    setFormOpen(true);
    setForm(doc ? {
      documentName: doc.documentName,
      description: doc.description || "",
      category: doc.category,
      isRequired: doc.isRequired,
      isActive: doc.isActive,
      file: null,
    } : blankForm);
    setFormError("");
    setPageError("");
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setFormError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.documentName.trim() || !form.category.trim()) {
      setFormError("Le nom et la catégorie sont obligatoires.");
      return;
    }
    if (!editing && !form.file) {
      setFormError("Ajoutez le modèle PDF à publier.");
      return;
    }
    if (form.file && (form.file.type !== "application/pdf" || !form.file.name.toLowerCase().endsWith(".pdf"))) {
      setFormError("Le modèle doit être un fichier PDF.");
      return;
    }
    if (form.file && form.file.size > 10 * 1024 * 1024) {
      setFormError("Le fichier ne doit pas dépasser 10 Mo.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await requiredDocumentService.save(editing?.id, form);
      setFormOpen(false);
      setEditing(null);
      reload();
    } catch (requestError) {
      setFormError(getApiError(requestError, "Impossible d'enregistrer ce document."));
    } finally {
      setSaving(false);
    }
  };

  const showPreview = async (doc) => {
    setPageError("");
    try {
      const blob = await requiredDocumentService.file(doc.id);
      setPreview({ name: doc.documentName, url: URL.createObjectURL(blob) });
    } catch (requestError) {
      setPageError(getApiError(requestError, "Impossible de prévisualiser ce modèle."));
    }
  };

  const download = async (doc) => {
    setPageError("");
    try {
      await requiredDocumentService.download(doc);
    } catch (requestError) {
      setPageError(getApiError(requestError, "Impossible de télécharger ce modèle."));
    }
  };

  const remove = async (doc) => {
    if (!window.confirm(`Supprimer « ${doc.documentName} » ?`)) return;
    setPageError("");
    try {
      await requiredDocumentService.remove(doc.id);
      reload();
    } catch (requestError) {
      setPageError(getApiError(requestError, "Impossible de supprimer ce document."));
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">StagePro · Administration</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">Documents à fournir</h1>
          <p className="mt-2 text-sm text-slate-600">Publiez les documents requis et leurs modèles PDF pour les étudiants.</p>
        </div>
        <Button onClick={() => openForm()} className="inline-flex items-center justify-center gap-2">
          <FilePlus2 aria-hidden="true" className="h-4 w-4" /> Ajouter un document
        </Button>
      </header>

      <div className="relative max-w-lg">
        <Search aria-hidden="true" className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Rechercher un document"
          placeholder="Rechercher par nom, catégorie ou description…"
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm"
        />
      </div>

      {pageError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{pageError}</p>}
      <PageState loading={loading} error={error} empty={!rows.length} emptyText="Aucun document ne correspond à votre recherche.">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Document</th><th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3">Type</th><th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Créé le</th><th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((doc) => (
                <tr key={doc.id} className="align-top">
                  <td className="px-4 py-4"><p className="font-semibold text-slate-900">{doc.documentName}</p><p className="mt-1 max-w-sm text-xs text-slate-500">{doc.description || "Aucune description."}</p></td>
                  <td className="px-4 py-4 text-slate-700">{doc.category}</td>
                  <td className="px-4 py-4">{doc.isRequired ? "Obligatoire" : "Facultatif"}</td>
                  <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${doc.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{doc.isActive ? "Actif" : "Inactif"}</span></td>
                  <td className="px-4 py-4 text-slate-600">{formatDate(doc.createdAt)}</td>
                  <td className="px-4 py-4"><div className="flex justify-end gap-1">
                    <button type="button" onClick={() => showPreview(doc)} aria-label={`Prévisualiser ${doc.documentName}`} title="Prévisualiser" className="rounded-lg p-2 text-indigo-700 hover:bg-indigo-50"><Eye className="h-4 w-4" /></button>
                    <button type="button" onClick={() => openForm(doc)} aria-label={`Modifier ${doc.documentName}`} title="Modifier" className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => remove(doc)} disabled={doc.isActive} aria-label={`Supprimer ${doc.documentName}`} title={doc.isActive ? "Désactivez ce document avant de le supprimer" : "Supprimer"} className="rounded-lg p-2 text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PageState>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="required-document-title">
          <form onSubmit={submit} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div><h2 id="required-document-title" className="text-xl font-bold">{editing ? "Modifier le document" : "Ajouter un document"}</h2><p className="mt-1 text-sm text-slate-500">Les étudiants verront uniquement les documents actifs.</p></div>
              <button type="button" onClick={closeForm} aria-label="Fermer" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <label className="block text-sm font-medium">Nom du document
              <input required maxLength={180} value={form.documentName} onChange={(event) => setForm({ ...form, documentName: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-medium">Description et instructions
              <textarea maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-medium">Catégorie ou étape du stage
              <input required maxLength={120} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Ex. Avant le stage" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block text-sm font-medium">Modèle PDF {editing && <span className="font-normal text-slate-500">(facultatif, laissez vide pour conserver le modèle actuel)</span>}
              <input type="file" accept=".pdf,application/pdf" onChange={(event) => setForm({ ...form, file: event.target.files?.[0] || null })} className="mt-1.5 block w-full rounded-lg border border-slate-300 p-2 text-sm" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">Type
                <select value={String(form.isRequired)} onChange={(event) => setForm({ ...form, isRequired: event.target.value === "true" })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2">
                  <option value="true">Obligatoire</option><option value="false">Facultatif</option>
                </select>
              </label>
              <label className="block text-sm font-medium">Publication
                <select value={String(form.isActive)} onChange={(event) => setForm({ ...form, isActive: event.target.value === "true" })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2">
                  <option value="true">Actif</option><option value="false">Inactif</option>
                </select>
              </label>
            </div>
            {formError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{formError}</p>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button type="button" variant="outline" onClick={closeForm}>Annuler</Button>
              <Button type="submit" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer"}</Button>
            </div>
          </form>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="template-preview-title">
          <section className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <header className="flex items-center justify-between gap-3 border-b p-4">
              <h2 id="template-preview-title" className="truncate font-semibold">{preview.name}</h2>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => {
                  const link = document.createElement("a");
                  link.href = preview.url;
                  link.download = `${preview.name}.pdf`;
                  link.click();
                }} className="inline-flex items-center gap-2"><Download className="h-4 w-4" /> Télécharger</Button>
                <button type="button" aria-label="Fermer l'aperçu" onClick={() => setPreview(null)} className="rounded-lg p-2 hover:bg-slate-100"><X className="h-5 w-5" /></button>
              </div>
            </header>
            <iframe title={`Aperçu de ${preview.name}`} src={preview.url} className="min-h-0 flex-1" />
          </section>
        </div>
      )}
    </div>
  );
}
