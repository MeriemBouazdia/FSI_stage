import { changePassword as savePassword } from "../../../../../../shared/auth-client.mjs";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { Check } from "lucide-react";

const defaults = { language: "fr", theme: "light", accent: "indigo", compact: false, emailAlerts: true, inAppAlerts: true };
const accents = {
  indigo: { name: "Indigo", value: "#4338ca" },
  blue: { name: "Bleu", value: "#2563eb" },
  emerald: { name: "Émeraude", value: "#059669" },
  violet: { name: "Violet", value: "#7c3aed" },
  rose: { name: "Rose", value: "#e11d48" },
};
function readSettings() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem("stagepro-settings") || "{}") }; }
  catch { return defaults; }
}
export default function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(readSettings);
  const [saved, setSaved] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [securityMessage, setSecurityMessage] = useState("");
  const { hash } = useLocation();
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [hash]);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    localStorage.setItem("appLang",settings.language); localStorage.setItem("appDarkMode", JSON.stringify(settings.theme==="dark")); document.documentElement.dir=settings.language==="ar"?"rtl":"ltr";
    document.documentElement.style.setProperty("--sp-accent", accents[settings.accent]?.value || accents.indigo.value);
    document.documentElement.dataset.compact = settings.compact ? "true" : "false";
    localStorage.setItem("stagepro-settings", JSON.stringify(settings));
  }, [settings]);
  const update = (key, value) => { setSettings(s => ({ ...s, [key]: value })); setSaved(false); };
  const save = () => { localStorage.setItem("stagepro-settings", JSON.stringify(settings)); setSaved(true); };
  const changePassword = async (e) => {
    e.preventDefault();
    if (!passwords.current || passwords.next.length < 8 || passwords.next !== passwords.confirm) {
      setSecurityMessage("Vérifiez le mot de passe actuel, la confirmation et utilisez au moins 8 caractères."); return;
    }
    try { await savePassword(passwords.current,passwords.next); setPasswords({current:"",next:"",confirm:""}); setSecurityMessage("Mot de passe modifié. Les autres sessions ont été fermées."); } catch(err) { setSecurityMessage(err.message); }
  };
  return <div className="mx-auto max-w-5xl space-y-6">
    <header><p className="text-xs font-bold uppercase tracking-[.18em] text-indigo-600">StagePro · Préférences</p><h1 className="mt-2 text-3xl font-bold text-slate-900">Paramètres</h1><p className="mt-2 text-sm text-slate-500">Personnalisez votre expérience, vos notifications et vos préférences de sécurité.</p></header>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold">Préférences générales</h2><p className="mt-1 text-sm text-slate-500">Compte connecté : {user?.nom || user?.email || "Utilisateur"}</p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <label className="text-sm font-semibold">Langue de préférence<select value={settings.language} onChange={e=>update("language",e.target.value)} className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-3 font-normal"><option value="fr">Français</option><option value="ar">العربية</option><option value="en">English</option></select><span className="mt-1 block text-xs font-normal text-slate-500">La préférence est enregistrée sur cet appareil. La traduction complète des écrans nécessite le catalogue multilingue de l’application.</span></label>
        <label className="text-sm font-semibold">Apparence<select value={settings.theme} onChange={e=>update("theme",e.target.value)} className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-3 font-normal"><option value="light">Mode clair</option><option value="dark">Mode sombre</option><option value="system">Selon le système</option></select></label>
      </div>
      <div className="mt-6"><p className="text-sm font-semibold">Couleur principale</p><div className="mt-3 flex flex-wrap gap-3">{Object.entries(accents).map(([key,c])=><button key={key} type="button" onClick={()=>update("accent",key)} aria-label={c.name} title={c.name} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${settings.accent===key?"border-slate-900 ring-2 ring-slate-200":"border-slate-200"}`}><span className="h-5 w-5 rounded-full" style={{background:c.value}}/>{c.name}{settings.accent===key&&<Check aria-hidden="true" className="h-4 w-4" />}</button>)}</div></div>
      <label className="mt-6 flex items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 text-sm"><span><b>Affichage compact</b><span className="block text-xs text-slate-500">Réduire les espacements dans les listes et tableaux</span></span><input type="checkbox" checked={settings.compact} onChange={e=>update("compact",e.target.checked)} className="h-5 w-5 accent-indigo-700"/></label>
      <div className="mt-5 flex items-center gap-3"><button onClick={save} className="rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-800">Enregistrer les préférences</button>{saved&&<span role="status" className="text-sm font-medium text-emerald-700">Préférences enregistrées.</span>}</div>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold">Notifications</h2><p className="mt-1 text-sm text-slate-500">Choisissez les alertes que vous souhaitez recevoir.</p>
      {[["inAppAlerts","Notifications dans StagePro","Alertes sur les dépôts, validations et remarques administratives."],["emailAlerts","Notifications par e-mail","Préférence enregistrée ; l’envoi dépend de la configuration du serveur."]].map(([key,label,desc])=><label key={key} className="mt-4 flex items-center justify-between gap-4 border-b border-slate-100 py-3 text-sm"><span><b>{label}</b><span className="block text-xs text-slate-500">{desc}</span></span><input type="checkbox" checked={settings[key]} onChange={e=>update(key,e.target.checked)} className="h-5 w-5 accent-indigo-700"/></label>)}
      <button onClick={save} className="mt-4 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold">Enregistrer</button>
    </section>
    <section id="securite" className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold">Sécurité et mot de passe</h2><p className="mt-1 text-sm text-slate-500">Ne partagez jamais votre mot de passe. Utilisez un mot de passe unique d’au moins 8 caractères.</p>
      <form onSubmit={changePassword} className="mt-4 grid gap-3 md:grid-cols-3"><input type="password" autoComplete="current-password" placeholder="Mot de passe actuel" value={passwords.current} onChange={e=>setPasswords(p=>({...p,current:e.target.value}))} className="rounded-xl border border-slate-300 p-3 text-sm"/><input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe" value={passwords.next} onChange={e=>setPasswords(p=>({...p,next:e.target.value}))} className="rounded-xl border border-slate-300 p-3 text-sm"/><input type="password" autoComplete="new-password" placeholder="Confirmer le nouveau" value={passwords.confirm} onChange={e=>setPasswords(p=>({...p,confirm:e.target.value}))} className="rounded-xl border border-slate-300 p-3 text-sm"/><button className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white md:col-span-3">Vérifier la demande</button></form>
      {securityMessage&&<p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{securityMessage}</p>}
      <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm"><b>Confidentialité</b><p className="mt-1 text-xs text-slate-500">Les dossiers et documents de stage doivent rester accessibles uniquement aux comptes autorisés. La gestion des sessions et la modification effective du mot de passe doivent être appliquées côté serveur.</p></div>
    </section>
  </div>;
}
