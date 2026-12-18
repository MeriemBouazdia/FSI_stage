import { http } from "../../../services/api";

export const userService = {
  listByRole: (role, search = "") => http.get("/users", { params: { role, search } }).then((r) => r.data),
  create: (user) => http.post("/users", user).then((r) => r.data),
  update: (id, user) => http.put(`/users/${id}`, user).then((r) => r.data),
  toggle: (id) => http.patch(`/users/${id}/toggle`).then((r) => r.data),
};
