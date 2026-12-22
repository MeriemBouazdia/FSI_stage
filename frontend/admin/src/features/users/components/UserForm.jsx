import { useState } from "react";
import Button from "../../../components/common/Button";

// Création (sans initial) ou modification (avec initial)
export default function UserForm({ role, initial, onSubmit }) {
  const [f, setF] = useState({
    nom: initial?.nom || "",
    email: initial?.email || "",
    password: "",
    matricule: initial?.matricule || "",
    niveau: initial?.niveau || "Licence",
    anneeAcademique: initial?.anneeAcademique || "",
    specialite: initial?.specialite || "",
    telephone: initial?.telephone || "",
  });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    if (!f.nom.trim() || !f.email.includes("@")) return setErr("Saisissez un nom et un e-mail valide.");
    if (!initial && f.password.length < 8) return setErr("Le mot de passe doit contenir au moins 8 caractères.");
    if (role === "etudiant" && !f.matricule.trim()) return setErr("Le matricule est obligatoire.");
    onSubmit({ ...f, role });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      {err && <p role="alert" className="text-rose-700">{err}</p>}
      <label className="block">Nom<input value={f.nom} onChange={set("nom")} className="mt-1 w-full rounded border p-2" /></label>
      <label className="block">E-mail<input type="email" value={f.email} onChange={set("email")} className="mt-1 w-full rounded border p-2" /></label>
      {!initial && <label className="block">Mot de passe temporaire<input type="password" autoComplete="new-password" value={f.password} onChange={set("password")} className="mt-1 w-full rounded border p-2" /></label>}
      {role === "etudiant" && <>
        <label className="block">Matricule<input value={f.matricule} onChange={set("matricule")} className="mt-1 w-full rounded border p-2" /></label>
        <label className="block">Niveau<select value={f.niveau} onChange={set("niveau")} className="mt-1 w-full rounded border p-2"><option>Licence</option><option>Master</option></select></label>
        <label className="block">Année académique<input value={f.anneeAcademique} onChange={set("anneeAcademique")} className="mt-1 w-full rounded border p-2" /></label>
      </>}
      {role === "encadrant" && <label className="block">Spécialité<input value={f.specialite} onChange={set("specialite")} className="mt-1 w-full rounded border p-2" /></label>}
      <label className="block">Téléphone<input value={f.telephone} onChange={set("telephone")} className="mt-1 w-full rounded border p-2" /></label>
      <Button>{initial ? "Enregistrer" : "Créer le compte"}</Button>
    </form>
  );
}
