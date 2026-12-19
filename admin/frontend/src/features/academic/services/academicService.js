import { db, respond, http } from "../../../services/api";

// kind : "departements" | "specialites" | "promotions"
export const academicService = {
  list: (kind) => respond(() => db[kind], () => http.get(`/academic/${kind}`)),
  add: (kind, nom) => respond(() => { db[kind].push({ id: Date.now(), nom }); }, () => http.post(`/academic/${kind}`, { nom })),
  remove: (kind, id) => respond(() => { db[kind] = db[kind].filter((x) => x.id !== id); }, () => http.delete(`/academic/${kind}/${id}`)),
};
