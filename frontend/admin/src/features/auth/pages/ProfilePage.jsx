import { useRef, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import ProfileForm from "../components/ProfileForm";
import Avatar from "../../../components/common/Avatar";
import Button from "../../../components/common/Button";
import { displayName, getPhoto, resizeImage, setPhoto } from "../../../utils/avatar";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ProfilePage() {
  const { user } = useAuth();
  const input = useRef(null);
  const [msg, setMsg] = useState({ ok: "", err: "" });

  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type)) return setMsg({ ok: "", err: "Choisissez une image JPG, PNG ou WebP." });
    if (file.size > 5 * 1024 * 1024) return setMsg({ ok: "", err: "L'image ne doit pas dépasser 5 Mo." });
    try {
      setPhoto(user.id, await resizeImage(file));
      setMsg({ ok: "Photo de profil mise à jour.", err: "" });
    } catch {
      setMsg({ ok: "", err: "Impossible de lire cette image." });
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Mon profil</h1>
      <section className="flex max-w-md flex-wrap items-center gap-4 rounded-lg bg-white p-6 shadow-sm">
        <Avatar user={user} size={80} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{displayName(user)}</p>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input ref={input} type="file" accept={TYPES.join(",")} onChange={pick} className="hidden" aria-label="Photo de profil" />
            <Button onClick={() => input.current.click()}>{getPhoto(user) ? "Changer la photo" : "Ajouter une photo"}</Button>
            {getPhoto(user) && <Button variant="outline" onClick={() => { setPhoto(user.id, ""); setMsg({ ok: "Photo supprimée.", err: "" }); }}>Supprimer</Button>}
          </div>
        </div>
        {msg.ok && <p role="status" className="w-full rounded bg-emerald-50 p-2 text-sm text-emerald-800">{msg.ok}</p>}
        {msg.err && <p role="alert" className="w-full rounded bg-rose-50 p-2 text-sm text-rose-700">{msg.err}</p>}
      </section>
      <ProfileForm />
    </div>
  );
}
