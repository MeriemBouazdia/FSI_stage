import { db, respond, http } from "../../../services/api";

const USE_REAL_DOCUMENT_API = import.meta.env.VITE_USE_REAL_DOCUMENT_API !== "false";
const run = (mock, real) => USE_REAL_DOCUMENT_API ? real() : respond(mock, real);

const mockFiles = new Map();

export const DOCUMENT_TYPES = [
  { code: "convention", label: "Convention de stage", template: "/modeles/Convention_de_stage.docx", levels: ["Licence", "Master"], description: "Convention entre l'université et l'organisme d'accueil, à compléter et faire signer par les deux parties." },
  { code: "engagement", label: "Dossier d'engagement, d'évaluation et de présence", templateLicence: "/modeles/Contrat_engagement_Licence.docx", templateMaster: "/modeles/Contrat_engagement_Master.docx", levels: ["Licence", "Master"], description: "Le fichier Word officiel contient le contrat d'engagement (page 1), la fiche d'évaluation (pages suivantes) et la feuille de présence. Remplissez les pages concernées puis déposez le dossier complet." },
  { code: "attestation", label: "Attestation de stage", templateLicence: "/modeles/Attestation_stage_Licence.docx", templateMaster: "/modeles/Attestation_stage_Master.docx", levels: ["Licence", "Master"], description: "Attestation à compléter et faire signer par le responsable de stage après la réalisation du stage." },
];

export const templateFor = (doc, level) => doc.template || (level === "Master" ? doc.templateMaster : doc.templateLicence) || null;

export const documentService = {
  forStudent: (studentId) => run(
    () => db.documents.filter((d) => d.etudiantId === studentId),
    () => http.get("/documents/mine")
  ),
  all: () => run(() => db.documents.map((d) => ({ ...d, etudiant: db.users.find((u) => u.id === d.etudiantId) })), () => http.get("/documents")),
  upload: (user, code, file) => run(() => {
    const previous = db.documents.find((d) => d.etudiantId === user.id && d.code === code);
    const record = { id: previous?.id || Date.now(), etudiantId: user.id, code, nomFichier: file.name, dateDepot: new Date().toISOString(), statut: "en_attente", commentaire: "" };
    if (previous) Object.assign(previous, record); else db.documents.unshift(record);
    mockFiles.set(record.id, file);
    return record;
  }, () => {
    const form = new FormData(); form.append("file", file); form.append("code", code);
    return http.post("/documents", form, { headers: { "Content-Type": "multipart/form-data" } });
  }),
  review: (id, statut, commentaire) => run(() => {
    const d = db.documents.find((x) => x.id === id); Object.assign(d, { statut, commentaire, dateValidation: new Date().toISOString() }); return d;
  }, () => http.patch(`/documents/${id}/review`, { statut, commentaire })),
  download: async (doc) => {
    let blob, filename = doc.nomFichier;
    if (!USE_REAL_DOCUMENT_API) {
      const file = mockFiles.get(doc.id);
      if (!file) throw new Error("Le fichier n'est plus disponible dans cette session de démonstration.");
      blob = file;
    } else {
      const response = await http.get(`/documents/${doc.id}/file`, { responseType: "blob" });
      blob = response.data;
    }
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  },
};
