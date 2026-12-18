import { useRef, useState } from "react";
import { CheckCircle2, Eye, FileSpreadsheet, Trash2 } from "lucide-react";
import Button from "../../../components/common/Button";
import PageState from "../../../components/common/PageState";
import useFetch from "../../../hooks/useFetch";
import { getApiError } from "../../../services/api";
import VerificationStatus from "../../documents/components/VerificationStatus";
import { officialStudentListService } from "../services/officialStudentListService";

const LIST_STATUS = {
  draft: ["Prévisualisation", "bg-amber-100 text-amber-800"],
  official: ["Officielle", "bg-emerald-100 text-emerald-800"],
  superseded: ["Historique", "bg-slate-100 text-slate-700"],
};

const dateLabel = (value) => value ? new Date(value).toLocaleString("fr-FR") : "—";

export default function OfficialStudentListsPage() {
  const history = useFetch(officialStudentListService.history, []);
  const [alertStatus, setAlertStatus] = useState("open");
  const alerts = useFetch(() => officialStudentListService.alerts(alertStatus), [alertStatus]);
  const [academicYear, setAcademicYear] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reviewNotes, setReviewNotes] = useState({});
  const importForm = useRef(null);

  const loadDetails = async (id) => {
    setError("");
    try {
      setPreview(await officialStudentListService.detail(id));
    } catch (requestError) {
      setError(getApiError(requestError, "Impossible de charger cette liste."));
    }
  };

  const importList = async (event) => {
    event.preventDefault();
    if (!file || !academicYear.trim()) return;
    setBusy("import");
    setError("");
    setMessage("");
    try {
      const result = await officialStudentListService.importList(academicYear.trim(), file);
      setPreview(result);
      setFile(null);
      importForm.current?.reset();
      history.reload();
      setMessage("Liste importée en prévisualisation. Elle n’est pas encore officielle.");
    } catch (requestError) {
      setError(getApiError(requestError, "Impossible d’importer ce fichier."));
    } finally {
      setBusy("");
    }
  };

  const confirmList = async () => {
    if (!preview || preview.status !== "draft" || preview.invalidRows || !preview.totalRows) return;
    if (!window.confirm(`Confirmer cette liste comme liste officielle pour ${preview.academicYear} ?`)) return;
    setBusy("confirm");
    setError("");
    try {
      await officialStudentListService.confirm(preview.id);
      setPreview(null);
      history.reload();
      setMessage(`La liste de ${preview.academicYear} est maintenant officielle.`);
    } catch (requestError) {
      setError(getApiError(requestError, "Impossible de confirmer cette liste."));
    } finally {
      setBusy("");
    }
  };

  const discardList = async (list) => {
    if (!window.confirm("Supprimer cette prévisualisation non confirmée ?")) return;
    setBusy(`discard-${list.id}`);
    setError("");
    try {
      await officialStudentListService.discard(list.id);
      if (preview?.id === list.id) setPreview(null);
      history.reload();
    } catch (requestError) {
      setError(getApiError(requestError, "Impossible de supprimer cette prévisualisation."));
    } finally {
      setBusy("");
    }
  };

  const reviewAlert = async (alert) => {
    setBusy(`alert-${alert.id}`);
    setError("");
    try {
      await officialStudentListService.reviewAlert(alert.id, reviewNotes[alert.id] || "");
      alerts.reload();
      setReviewNotes((current) => ({ ...current, [alert.id]: "" }));
    } catch (requestError) {
      setError(getApiError(requestError, "Impossible de mettre à jour cette alerte."));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">StagePro · Administration</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">Listes officielles des étudiants</h1>
        <p className="mt-2 text-sm text-slate-600">Importez les listes par année académique, vérifiez les lignes, puis confirmez leur publication officielle.</p>
      </header>

      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">{message}</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-slate-900">Importer une nouvelle liste</h2>
        <p className="mt-1 text-sm text-slate-600">Formats .xlsx et .csv. Colonnes requises : Matricule, Prénom/Name et Nom/Surname. Maximum 5 Mo et 25 000 lignes.</p>
        <form ref={importForm} onSubmit={importList} className="mt-4 grid gap-3 md:grid-cols-[minmax(160px,220px)_1fr_auto] md:items-end">
          <label className="block text-sm font-medium">Année académique
            <input required maxLength={20} value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} placeholder="2026/2027" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="block text-sm font-medium">Fichier officiel
            <input required type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-1.5 block w-full rounded-lg border border-slate-300 p-2 text-sm" />
          </label>
          <Button type="submit" disabled={!file || !academicYear.trim() || Boolean(busy)} className="inline-flex items-center justify-center gap-2">
            <FileSpreadsheet aria-hidden="true" className="h-4 w-4" /> {busy === "import" ? "Analyse…" : "Importer et prévisualiser"}
          </Button>
        </form>
      </section>

      {preview && (
        <section className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">Prévisualisation avant publication</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{preview.academicYear} · {preview.sourceFilename}</h2>
              <p className="mt-1 text-sm text-slate-600">{preview.totalRows} ligne(s) · {preview.invalidRows} ligne(s) à corriger</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${(LIST_STATUS[preview.status] || LIST_STATUS.draft)[1]}`}>{(LIST_STATUS[preview.status] || LIST_STATUS.draft)[0]}</span>
          </div>
          {preview.invalidRows > 0 && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">La liste ne peut pas devenir officielle tant que les lignes signalées ne sont pas corrigées. Importez à nouveau le fichier corrigé.</p>}
          <div className="max-h-[28rem] overflow-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-3 py-2">Ligne</th><th className="px-3 py-2">Matricule</th><th className="px-3 py-2">Prénom</th><th className="px-3 py-2">Nom</th><th className="px-3 py-2">Contrôle</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(preview.entries || []).map((entry) => (
                  <tr key={entry.id || entry.rowNumber} className={entry.issues?.length ? "bg-rose-50/60" : ""}>
                    <td className="px-3 py-2 text-slate-500">{entry.rowNumber}</td>
                    <td className="px-3 py-2">{entry.matricule || entry.studentNumber || "—"}</td>
                    <td className="px-3 py-2">{entry.givenName || "—"}</td>
                    <td className="px-3 py-2">{entry.surname || "—"}</td>
                    <td className="px-3 py-2">{entry.issues?.length ? <span className="text-rose-800">{entry.issues.join(" ")}</span> : <span className="text-emerald-700">Valide</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            {preview.status === "draft" && <Button variant="outline" disabled={Boolean(busy)} onClick={() => discardList(preview)}>Annuler cette prévisualisation</Button>}
            {preview.status === "draft" && <Button disabled={Boolean(busy) || preview.invalidRows > 0 || !preview.totalRows} onClick={confirmList} className="inline-flex items-center gap-2"><CheckCircle2 aria-hidden="true" className="h-4 w-4" />{busy === "confirm" ? "Confirmation…" : "Confirmer comme officielle"}</Button>}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div><h2 className="text-xl font-bold text-slate-900">Historique des listes</h2><p className="mt-1 text-sm text-slate-600">Les listes officielles remplacées restent consultables pour leur année académique.</p></div>
        <PageState loading={history.loading} error={history.error} empty={!history.data?.length} emptyText="Aucune liste importée.">
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Année</th><th className="px-4 py-3">Fichier</th><th className="px-4 py-3">Lignes</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3">Importée</th><th className="px-4 py-3">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {(history.data || []).map((list) => (
                  <tr key={list.id}>
                    <td className="px-4 py-3 font-semibold">{list.academicYear}</td><td className="px-4 py-3">{list.sourceFilename}</td>
                    <td className="px-4 py-3">{list.totalRows} <span className={list.invalidRows ? "text-rose-700" : "text-slate-500"}>({list.invalidRows} à corriger)</span></td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${(LIST_STATUS[list.status] || LIST_STATUS.draft)[1]}`}>{(LIST_STATUS[list.status] || LIST_STATUS.draft)[0]}</span></td>
                    <td className="px-4 py-3 text-slate-600">{dateLabel(list.createdAt)}</td>
                    <td className="px-4 py-3"><div className="flex gap-1">
                      <button type="button" onClick={() => loadDetails(list.id)} aria-label={`Afficher la liste ${list.academicYear}`} title="Afficher" className="rounded-lg p-2 text-indigo-700 hover:bg-indigo-50"><Eye className="h-4 w-4" /></button>
                      {list.status === "draft" && <button type="button" disabled={Boolean(busy)} onClick={() => discardList(list)} aria-label="Supprimer la prévisualisation" title="Supprimer la prévisualisation" className="rounded-lg p-2 text-rose-700 hover:bg-rose-50 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PageState>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-xl font-bold text-slate-900">Alertes de vérification</h2><p className="mt-1 text-sm text-slate-600">Les cas nécessitant une décision restent à examiner par l’Admin.</p></div>
          <select value={alertStatus} onChange={(event) => setAlertStatus(event.target.value)} aria-label="Filtrer les alertes" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><option value="open">À examiner</option><option value="reviewed">Examinées</option><option value="all">Toutes</option></select>
        </div>
        <PageState loading={alerts.loading} error={alerts.error} empty={!alerts.data?.length} emptyText="Aucune alerte pour ce filtre.">
          <div className="space-y-3">
            {(alerts.data || []).map((alert) => (
              <article key={alert.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div><h3 className="font-semibold text-slate-900">{alert.studentName} · {alert.matricule || "Matricule manquant"}</h3><p className="mt-1 text-xs text-slate-500">{alert.academicYear || "Année non renseignée"} · {alert.documentCode} · {dateLabel(alert.createdAt)}</p></div>
                  <VerificationStatus status={alert.verificationStatus} />
                </div>
                <p className="mt-3 text-sm text-slate-700">{alert.details}</p>
                {alert.status === "open" ? (
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input value={reviewNotes[alert.id] || ""} onChange={(event) => setReviewNotes((current) => ({ ...current, [alert.id]: event.target.value }))} maxLength={1000} aria-label={`Note pour l’alerte de ${alert.studentName}`} placeholder="Note d’examen (facultative)" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    <Button disabled={busy === `alert-${alert.id}`} onClick={() => reviewAlert(alert)}>{busy === `alert-${alert.id}` ? "Enregistrement…" : "Marquer comme examinée"}</Button>
                  </div>
                ) : <p className="mt-3 text-xs text-slate-500">Examinée le {dateLabel(alert.reviewedAt)}{alert.reviewNote ? ` · ${alert.reviewNote}` : ""}</p>}
              </article>
            ))}
          </div>
        </PageState>
      </section>
    </div>
  );
}
