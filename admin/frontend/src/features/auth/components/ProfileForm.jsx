import { useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import Button from "../../../components/common/Button";

// Champs propres à chaque rôle
const EXTRA = {
  etudiant: [["telephone","Téléphone"]],
  encadrant: [["specialite", "Spécialité"], ["telephone", "Téléphone"]],
  admin: [["telephone","Téléphone"]],
  responsable:[["telephone","Téléphone"]],
};

export default function ProfileForm() {
  const { user, updateProfile } = useAuth();
  const fields = [["nom", "Nom"], ["email", "E-mail"], ...EXTRA[user.role]];
  const [f, setF] = useState(Object.fromEntries(fields.map(([k]) => [k, user[k] || (k==="telephone"?user.phone:"") || ""])));
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.nom.trim()) return setMsg("Le nom est obligatoire.");
    if (!f.email.includes("@")) return setMsg("Saisissez un e-mail valide.");
    try{await updateProfile(f);setMsg("Profil enregistré.");}catch(e){setMsg(e.response?.data?.message||e.message);}
  };

  return (
    <form onSubmit={submit} className="max-w-md space-y-4 rounded-lg bg-white p-6 shadow-sm">
      {msg && <p role="status" className="rounded bg-slate-100 p-2 text-sm">{msg}</p>}
      {fields.map(([k, label]) => (
        <label key={k} className="block text-sm">{label}
          <input type={k === "email" ? "email" : "text"} value={f[k]} onChange={set(k)} className="mt-1 w-full rounded border p-2" />
        </label>
      ))}
      <Button>Enregistrer les modifications</Button>
    </form>
  );
}
