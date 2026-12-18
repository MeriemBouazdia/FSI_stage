import { db, respond, http } from "../../../services/api";

export const notificationService = {
  list: (uid) => respond(() => db.notifications.filter((n) => n.userId === uid), () => http.get("/notifications")),
  markAllRead: (uid) => respond(() => { db.notifications.filter((n) => n.userId === uid).forEach((n) => { n.lu = true; }); }, () => http.patch("/notifications/read-all")),
  markRead: (id) => respond(() => { db.notifications.find((n) => n.id === id).lu = true; }, () => http.patch(`/notifications/${id}/read`)),
};
