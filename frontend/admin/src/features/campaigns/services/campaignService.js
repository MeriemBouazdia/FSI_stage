import { db, respond, http } from "../../../services/api";

export const campaignService = {
  list: () => respond(() => db.campagnes, () => http.get("/campagnes")),
  create: (c) => respond(() => { db.campagnes.unshift({ ...c, id: Date.now(), active: true }); }, () => http.post("/campagnes", c)),
  toggle: (id) => respond(() => { const c = db.campagnes.find((x) => x.id === id); c.active = !c.active; }, () => http.patch(`/campagnes/${id}/toggle`)),
};
