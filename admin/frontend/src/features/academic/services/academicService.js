import { db, respond, http } from "../../../services/api";

// kind : "departements" | "specialites" | "promotions"
export const academicService = {
  list: (kind) => respond(() => db[kind], () => http.get(`/${kind}`)),
  add: (kind, nom) => respond(() => { db[kind].push({ id: Date.now(), nom }); }, () => http.post(`/${kind}`, { nom })),
  remove: (kind, id) => respond(() => { db[kind] = db[kind].filter((x) => x.id !== id); }, () => http.delete(`/${kind}/${id}`)),
};
