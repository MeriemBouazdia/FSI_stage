import { useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { MENUS } from "../../utils/menus";
import { displayName } from "../../utils/avatar";
import Avatar from "./Avatar";
import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  FileText,
  FolderOpen,
  GraduationCap,
  Home,
  Inbox,
  Landmark,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserRoundCheck,
  Users,
  BriefcaseBusiness,
  X,
  ClipboardList,
} from "lucide-react";

const ICONS = {
  "/dashboard": BarChart3,
  "/documents": FileText,
  "/documents/review": FolderOpen,
  "/documents/required": ClipboardList,
  "/students/official-lists": ClipboardList,
  "/settings": Settings,
  "/stages": BriefcaseBusiness,
  "/applications": Inbox,
  "/applications/all": Inbox,
  "/my-internship": GraduationCap,
  "/reports": FileText,
  "/evaluation": ClipboardCheck,
  "/supervision/students": Users,
  "/supervision/reports": FileText,
  "/users/students": GraduationCap,
  "/users/teachers": UserRoundCheck,
  "/users/administrators": ShieldCheck,
  "/academic": Landmark,
  "/campaigns": CalendarDays,
  "/statistics": TrendingUp,
  "/internship-requests": ClipboardList,
  "/documents/tracking": FolderOpen,
};
const FOCUSABLE = 'a[href],button:not([disabled])';

// Menu latéral : caché par défaut, s'ouvre depuis la barre du haut.
export default function Sidebar({ onClose, returnFocusTo }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const panel = useRef(null);
  const first = useRef(true);

  useEffect(() => { if (first.current) first.current = false; else onClose(); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current.querySelector(FOCUSABLE)?.focus();
    const key = (e) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const f = [...panel.current.querySelectorAll(FOCUSABLE)];
      const a = document.activeElement;
      if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", key); returnFocusTo?.current?.focus(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const links = [["/", "Accueil"], ...MENUS[user.role]];
  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Menu principal">
      <div className="sp-backdrop absolute inset-0 bg-black/50" onClick={onClose} />
      <aside ref={panel} className="sp-drawer absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col bg-white text-slate-800 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <Link to="/dashboard" className="text-lg font-semibold">Gestion des stages</Link>
          <button type="button" onClick={onClose} aria-label="Fermer le menu" className="grid h-9 w-9 place-items-center rounded-full hover:bg-slate-100"><X aria-hidden="true" className="h-5 w-5" /></button>
        </div>
        <Link to="/profile" className="mx-3 mt-3 flex items-center gap-3 rounded-lg p-2 hover:bg-slate-100">
          <Avatar user={user} size={40} />
          <span className="min-w-0"><b className="block truncate text-sm">{displayName(user)}</b><span className="block truncate text-xs text-slate-500">{user.email}</span></span>
        </Link>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Navigation principale">
          {links.map(([to, label]) => (
            to.startsWith("/student/")||to.startsWith("/encadreur/")?<a key={to} href={to} className="block rounded p-3">{label}</a>:<NavLink key={to} to={to} end className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? "bg-brand text-white" : "text-slate-700 hover:bg-slate-100"}`}>
              {(() => {
                const Icon = to === "/" ? Home : (ICONS[to] || BriefcaseBusiness);
                return <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />;
              })()}
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </div>
  );
}
