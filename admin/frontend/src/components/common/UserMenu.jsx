import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { displayName, ROLE_LABELS } from "../../utils/avatar";
import Avatar from "./Avatar";
import { ChevronDown, LockKeyhole, LogOut, Settings, UserRound } from "lucide-react";

const ITEMS = [
  ["/profile", UserRound, "Profil"],
  ["/settings", Settings, "Paramètres"],
  ["/settings#securite", LockKeyhole, "Sécurité"],
];
const ITEM = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm font-medium text-slate-800 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none";

// Menu du compte (clic sur la photo ou le nom) : Profil · Paramètres · Sécurité · Déconnexion
export default function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const btn = useRef(null);
  const name = displayName(user);

  useEffect(() => setOpen(false), [pathname, hash]);

  useEffect(() => {
    if (!open) return;
    const items = () => [...root.current.querySelectorAll('[role="menuitem"]')];
    items()[0]?.focus();
    const down = (e) => { if (!root.current.contains(e.target)) setOpen(false); };
    const key = (e) => {
      if (e.key === "Escape") { setOpen(false); btn.current.focus(); }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const list = items();
        const i = list.indexOf(document.activeElement);
        list[(i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length].focus();
      }
      if (e.key === "Tab") setOpen(false);
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button ref={btn} type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full py-1 pe-3 ps-1 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
        <Avatar user={user} size={36} />
        <span className="hidden max-w-[10rem] truncate text-sm font-medium sm:inline">{name}</span>
        <ChevronDown aria-hidden="true" className="h-4 w-4 opacity-70" />
      </button>

      {open && (
        <div role="menu" aria-label="Menu du compte" className="absolute end-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl">
          <Link to="/profile" role="menuitem" className="mb-1 flex items-center gap-3 rounded-lg p-3 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none">
            <Avatar user={user} size={48} />
            <span className="min-w-0">
              <b className="block truncate">{name}</b>
              <span className="block truncate text-xs text-slate-500">{user.email}</span>
              <span className="mt-0.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{ROLE_LABELS[user.role]}</span>
            </span>
          </Link>
          <hr className="my-1 border-slate-200" />
          {ITEMS.map(([to, Icon, label]) => (
            <Link key={to} to={to} role="menuitem" className={ITEM}><Icon aria-hidden="true" className="h-5 w-5 shrink-0" />{label}</Link>
          ))}
          <hr className="my-1 border-slate-200" />
          <button type="button" role="menuitem" className={ITEM} onClick={async () => { try { await logout(); } catch { window.alert("Déconnexion impossible. Réessayez."); } }}>
            <LogOut aria-hidden="true" className="h-5 w-5 shrink-0" />Déconnexion
          </button>
        </div>
      )}
    </div>
  );
}
