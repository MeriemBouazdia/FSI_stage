import { useMemo, useState } from "react";
import useFetch from "../../../hooks/useFetch";
import Button from "../../../components/common/Button";
import PageState from "../../../components/common/PageState";
import Modal from "../../../components/common/Modal";
import SignaturePad from "../../../components/common/SignaturePad";
import { operationsService } from "../services/operationsService";
import { userService } from "../../users/services/userService";

const STATUS_LABELS = {
  available: "Disponible",
  distributed: "Réservé / Distribué",
  returned: "Retourné · numéro clôturé",
  lost: "Perdu · indisponible",
};

const localDateInputValue = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

function StatusPill({ status }) {
  const styles = {
    available: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    distributed: "bg-amber-50 text-amber-800 ring-amber-200",
    returned: "bg-slate-100 text-slate-700 ring-slate-200",
    lost: "bg-rose-50 text-rose-800 ring-rose-200",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status] || styles.available}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export default function DocumentTrackingPage() {
  const tracking = useFetch(() => operationsService.tracking(), []);
  const students = useFetch(() => userService.listByRole("etudiant"), []);
  const sheets = useFetch(() => operationsService.availableSheets(), []);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [studentFilter, setStudentFilter] = useState("");
  const [sort, setSort] = useState({ key: "withdrawn_at", dir: "desc" });
  const [message, setMessage] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [distributionOpen, setDistributionOpen] = useState(false);
  const [returningDocument, setReturningDocument] = useState(null);
  const [returnDate, setReturnDate] = useState(localDateInputValue);
  const [sheetForm, setSheetForm] = useState({ documentNumber: "", documentType: "Document de stage" });
  const [distribution, setDistribution] = useState({ studentId: "", sheetId: "", signatureData: "" });

  const reload = () => {
    tracking.reload();
    sheets.reload();
  };
  const years = useMemo(
    () => [...new Set((tracking.data || []).map((row) => row.academic_year).filter(Boolean))].sort().reverse(),
    [tracking.data]
  );
  const rows = useMemo(() => {
    const filtered = (tracking.data || []).filter((row) =>
      (!status || row.status === status) &&
      (!academicYear || row.academic_year === academicYear) &&
      (!studentFilter || String(row.student_user_id) === studentFilter) &&
      `${row.document_number || ""} ${row.document_type || ""} ${row.student_name || ""} ${row.matricule || ""} ${row.academic_year || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
    return [...filtered].sort((a, b) => {
      const av = a[sort.key] ?? "";
      const bv = b[sort.key] ?? "";
      const comparison = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sort.dir === "asc" ? comparison : -comparison;
    });
  }, [tracking.data, search, status, academicYear, studentFilter, sort]);
  const selectedStudent = (students.data || []).find((student) => String(student.id) === distribution.studentId);
  const sortBy = (key) => setSort((current) => ({ key, dir: current.key === key && current.dir === "asc" ? "desc" : "asc" }));

  const createSheet = async (event) => {
    event.preventDefault();
    setMessage("");
    try {
      await operationsService.createSheet(sheetForm);
      setSheetOpen(false);
      setSheetForm({ documentNumber: "", documentType: "Document de stage" });
      reload();
      setMessage("Numéro ajouté à la liste des documents disponibles.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Impossible d'enregistrer le numéro.");
    }
  };

  const distribute = async (event) => {
    event.preventDefault();
    setMessage("");
    if (!distribution.signatureData) {
      setMessage("La signature électronique est obligatoire.");
      return;
    }
    if (!selectedStudent?.anneeAcademique?.trim()) {
      setMessage("Renseignez l’année académique du compte étudiant avant l’attribution.");
      return;
    }
    try {
      await operationsService.distribute(distribution);
      setDistributionOpen(false);
      setDistribution({ studentId: "", sheetId: "", signatureData: "" });
      reload();
      setMessage("Numéro attribué, signature enregistrée et retrait daté.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Impossible d'enregistrer l'attribution.");
    }
  };

  const returnDocument = async () => {
    try {
      await operationsService.returnDocument(returningDocument.id, returnDate);
      reload();
      setReturningDocument(null);
      setMessage(`Retour du ${new Date(`${returnDate}T00:00:00`).toLocaleDateString("fr-FR")} enregistré. Le numéro est définitivement clôturé.`);
    } catch (error) {
      setMessage(error.response?.data?.message || "Impossible d'enregistrer le retour.");
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">StagePro · Administration</p>
          <h1 className="mt-1 text-3xl font-bold">Numérotation et suivi des documents</h1>
          <p className="mt-2 text-sm text-slate-600">Chaque numéro attribué reste réservé jusqu’au retour physique, puis est définitivement clôturé.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setSheetOpen(true)}>Ajouter un numéro</Button>
          <Button onClick={() => setDistributionOpen(true)}>Attribuer un numéro</Button>
        </div>
      </header>

      {message && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">{message}</p>}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher par étudiant, matricule ou numéro…"
          aria-label="Rechercher des documents"
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm sm:max-w-md"
        />
        <select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} aria-label="Filtrer par année académique" className="rounded-xl border border-slate-300 px-4 py-3 text-sm">
          <option value="">Toutes les années</option>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
        <select value={studentFilter} onChange={(event) => setStudentFilter(event.target.value)} aria-label="Filtrer par étudiant" className="rounded-xl border border-slate-300 px-4 py-3 text-sm">
          <option value="">Tous les étudiants</option>
          {(students.data || []).map((student) => <option key={student.id} value={student.id}>{student.nom}</option>)}
        </select>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filtrer par statut" className="rounded-xl border border-slate-300 px-4 py-3 text-sm">
          <option value="">Tous les statuts</option>
          <option value="available">Disponible</option>
          <option value="distributed">Réservé / Distribué</option>
          <option value="returned">Retourné · clôturé</option>
          <option value="lost">Perdu · indisponible</option>
        </select>
        <Button variant="outline" onClick={() => operationsService.exportTracking().catch(() => setMessage("Export Excel impossible."))}>Exporter Excel</Button>
      </div>

      <PageState loading={tracking.loading} error={tracking.error} empty={!rows.length} emptyText="Aucun numéro ne correspond à ces filtres.">
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-[1180px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                {[["document_number", "Numéro"], ["student_name", "Étudiant"], ["matricule", "Matricule"], ["academic_year", "Année académique"], ["withdrawn_at", "Retrait"], ["signature_status", "Signature"], ["returned_at", "Retour"]].map(([key, label]) => (
                  <th key={key} scope="col" className="cursor-pointer p-3" onClick={() => sortBy(key)}>{label}{sort.key === key ? (sort.dir === "asc" ? " ↑" : " ↓") : ""}</th>
                ))}
                <th scope="col" className="p-3">Statut</th>
                <th scope="col" className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.sheet_id} className="border-t border-slate-100">
                  <td className="p-3 font-semibold text-slate-900">{row.document_number}</td>
                  <td className="p-3">{row.student_name || "—"}</td>
                  <td className="p-3">{row.matricule || "—"}</td>
                  <td className="p-3">{row.academic_year || "—"}</td>
                  <td className="p-3">{row.withdrawn_at ? new Date(row.withdrawn_at).toLocaleString("fr-FR") : "—"}</td>
                  <td className="p-3">{row.signature_status === "signed" ? "Signée" : row.signature_status === "unsigned" ? "Non signée" : "—"}</td>
                  <td className="p-3">{row.returned_at ? new Date(row.returned_at).toLocaleDateString("fr-FR") : "—"}</td>
                  <td className="p-3"><StatusPill status={row.status} /></td>
                  <td className="p-3">{row.status === "distributed" && <Button variant="outline" onClick={() => { setReturningDocument(row); setReturnDate(localDateInputValue()); }}>Enregistrer le retour</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PageState>

      <Modal open={sheetOpen} title="Ajouter un numéro spécial" onClose={() => setSheetOpen(false)}>
        <form onSubmit={createSheet} className="space-y-3">
          <p className="text-sm text-slate-600">Le numéro sera disponible jusqu’à son attribution. Tout numéro retourné reste définitivement clôturé.</p>
          <label className="block text-sm font-medium">Numéro unique<input required value={sheetForm.documentNumber} onChange={(event) => setSheetForm({ ...sheetForm, documentNumber: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
          <label className="block text-sm font-medium">Type de document<input required value={sheetForm.documentType} onChange={(event) => setSheetForm({ ...sheetForm, documentType: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
          <Button>Ajouter le numéro</Button>
        </form>
      </Modal>

      <Modal open={distributionOpen} title="Attribuer et enregistrer le retrait" onClose={() => setDistributionOpen(false)}>
        <form onSubmit={distribute} className="space-y-4">
          <label className="block text-sm font-medium">Étudiant
            <select required value={distribution.studentId} onChange={(event) => setDistribution({ ...distribution, studentId: event.target.value })} className="mt-1 w-full rounded-lg border p-2">
              <option value="">Sélectionner un étudiant</option>
              {(students.data || []).map((student) => (
                <option key={student.id} value={student.id}>{student.nom} — {student.matricule || "Sans matricule"} · {student.anneeAcademique || "Année académique à renseigner"}</option>
              ))}
            </select>
          </label>
          {selectedStudent && (
            <p className={`rounded-lg p-3 text-sm ${selectedStudent.anneeAcademique ? "bg-slate-50 text-slate-700" : "bg-amber-50 text-amber-800"}`}>
              Année académique : <strong>{selectedStudent.anneeAcademique || "non renseignée"}</strong>
              {!selectedStudent.anneeAcademique && <span>. Complétez le profil étudiant avant l’attribution.</span>}
            </p>
          )}
          <label className="block text-sm font-medium">Numéro disponible
            <select required value={distribution.sheetId} onChange={(event) => setDistribution({ ...distribution, sheetId: event.target.value })} className="mt-1 w-full rounded-lg border p-2">
              <option value="">Sélectionner</option>
              {(sheets.data || []).map((sheet) => <option key={sheet.id} value={sheet.id}>{sheet.document_number} — {sheet.document_type}</option>)}
            </select>
          </label>
          <div>
            <p className="mb-2 text-sm font-medium">Signature de l’étudiant (obligatoire)</p>
            <SignaturePad onChange={(signatureData) => setDistribution((current) => ({ ...current, signatureData }))} />
          </div>
          <Button disabled={!selectedStudent?.anneeAcademique}>Confirmer l’attribution et le retrait</Button>
        </form>
      </Modal>

      <Modal open={Boolean(returningDocument)} title="Enregistrer le retour physique" onClose={() => setReturningDocument(null)}>
        {returningDocument && (
          <form onSubmit={(event) => { event.preventDefault(); returnDocument(); }} className="space-y-4">
            <p className="text-sm text-slate-600">Confirmez la réception physique du document <strong>{returningDocument.document_number}</strong> de la part de <strong>{returningDocument.student_name}</strong>. Le numéro sera définitivement clôturé.</p>
            <label className="block text-sm font-medium">Date réelle du retour
              <input required type="date" value={returnDate} max={localDateInputValue()} onChange={(event) => setReturnDate(event.target.value)} className="mt-1 w-full rounded-lg border p-2" />
            </label>
            <Button disabled={!returnDate}>Confirmer le retour et clôturer le numéro</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
