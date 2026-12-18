import { http } from "./api";

export const authService = {
  login: (email, password) => http.post("/auth/login", { email, password }).then((r) => r.data),
  me: () => http.get("/auth/me").then((r) => r.data),
  register: (data) => http.post("/auth/register", {
    fullName: data.nom,
    email: data.email,
    password: data.password,
    level: data.niveau,
    registrationNumber: data.numeroInscription,
  }).then((r) => r.data),
  updateProfile: (_id, data) => http.put("/auth/profile", {
    nom: data.nom,
    email: data.email,
    telephone: data.telephone,
    specialite: data.specialite,
    niveau: data.niveau,
    anneeAcademique: data.anneeAcademique,
  }).then((r) => r.data),
};
