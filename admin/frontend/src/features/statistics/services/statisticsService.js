import { db, respond, http } from "../../../services/api";

const count = (arr, f) => arr.filter(f).length;
const group = (arr, key) =>
  Object.entries(arr.reduce((m, x) => { const k = key(x); m[k] = (m[k] || 0) + 1; return m; }, {})).map(([label, value]) => ({ label, value }));
const ROLES = { etudiant: "Étudiants", encadrant: "Encadrants", admin: "Administrateurs" };
const STATUTS = { en_attente: "En attente", acceptee: "Acceptées", refusee: "Refusées" };

export const statisticsService = {
  // Cartes du tableau de bord : [libellé, valeur] selon le rôle
  dashboard: (user) =>
    respond(
      () => {
        const myApps = db.applications.filter((a) => a.etudiantId === user.id);
        const mine = db.assignments.filter((a) => a.encadrantId === user.id);
        const ids = mine.map((a) => a.etudiantId);
        const unread = count(db.notifications, (n) => n.userId === user.id && !n.lu);
        if (user.role === "etudiant")
          return [["Candidatures envoyées", myApps.length], ["Candidatures acceptées", count(myApps, (a) => a.statut === "acceptee")], ["Rapports déposés", count(db.reports, (r) => r.etudiantId === user.id)], ["Notifications non lues", unread]];
        if (user.role === "encadrant")
          return [["Étudiants affectés", mine.length], ["Rapports à consulter", count(db.reports, (r) => ids.includes(r.etudiantId))], ["Avancement moyen", `${mine.length ? Math.round(mine.reduce((s, a) => s + a.progression, 0) / mine.length) : 0} %`], ["Évaluations validées", count(db.evaluations, (e) => ids.includes(e.etudiantId) && e.validee)]];
        return [["Étudiants", count(db.users, (u) => u.role === "etudiant")], ["Offres", db.stages.length], ["Candidatures", db.applications.length]];
      },
      () => http.get("/stats/dashboard")
    ),
  // Statistiques générales (administrateur)
  global: () =>
    respond(
      () => ({
        parDomaine: group(db.stages, (s) => s.domaine),
        parStatut: group(db.applications, (a) => STATUTS[a.statut]),
        parRole: group(db.users, (u) => ROLES[u.role]),
      }),
      () => http.get("/stats")
    ),
};
