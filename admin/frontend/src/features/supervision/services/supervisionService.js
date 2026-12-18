import { db, respond, http } from "../../../services/api";

const join = (a) => ({
  ...a,
  etudiant: db.users.find((u) => u.id === a.etudiantId)?.nom,
  encadrant: db.users.find((u) => u.id === a.encadrantId),
});

export const supervisionService = {
  forSupervisor: (id) => respond(() => db.assignments.filter((a) => a.encadrantId === id).map(join), () => http.get("/supervision/mine")),
  forStudent: (id) => respond(
    () => { const a = db.assignments.find((x) => x.etudiantId === id); return a ? join(a) : null; },
    () => http.get("/supervision/mine").then(({ data }) => ({
      data: data.find((assignment) => Number(assignment.etudiantId) === Number(id)) || null,
    }))
  ),
  detail: (etudiantId) =>
    respond(
      () => {
        const id = Number(etudiantId);
        return {
          etudiant: db.users.find((u) => u.id === id),
          stage: db.applications.find((a) => a.etudiantId === id && a.statut === "acceptee") || null,
          assignment: db.assignments.find((a) => a.etudiantId === id) || null,
          reports: db.reports.filter((r) => r.etudiantId === id),
          evaluation: db.evaluations.find((e) => e.etudiantId === id) || null,
        };
      },
      () => http.get(`/supervision/students/${etudiantId}`)
    ),
  setProgress: (id, progression) => respond(() => { db.assignments.find((a) => a.id === id).progression = progression; }, () => http.patch(`/supervision/${id}`, { progression })),
};
