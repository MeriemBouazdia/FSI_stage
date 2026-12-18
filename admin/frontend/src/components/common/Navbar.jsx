import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Menu, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import NotificationBell from "../../features/notifications/components/NotificationBell";
import UserMenu from "./UserMenu";
import Sidebar from "./Sidebar";

// Barre du haut : titre à gauche ; notifications et compte à droite.
// Les écrans principaux sont accessibles depuis le menu latéral.
export default function Navbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const burger = useRef(null);
  return (
    <>
      <header className={`sticky top-0 z-30 border-b px-4 py-3 backdrop-blur-xl sm:px-6 ${user ? "border-slate-800 bg-ink text-white shadow-md" : "border-slate-200/80 bg-white/95 text-slate-900"}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
          {user && (
            <button ref={burger} type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" aria-haspopup="dialog" aria-expanded={open}
              className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
          )}
            <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 rounded-lg px-1 py-1 font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${user ? "bg-white/10 text-teal-200" : "bg-teal-50 text-teal-800"}`}>
                <FileText aria-hidden="true" className="h-5 w-5" />
              </span>
              <span className="truncate text-base sm:text-lg">Gestion des stages</span>
            </Link>
          </div>

        {user ? (
          <div className="flex items-center gap-1 sm:gap-2">
            <NotificationBell />
            <UserMenu />
          </div>
        ) : (
          <>
            <nav aria-label="Navigation principale" className="hidden items-center gap-1 sm:flex">
              <Link to="/" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-teal-800">Accueil</Link>
              <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-teal-800">Connexion</Link>
              <Link to="/register" className="ml-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">Inscription</Link>
            </nav>
            <button type="button" aria-label={mobileNavOpen ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={mobileNavOpen} aria-controls="mobile-public-navigation" onClick={() => setMobileNavOpen((value) => !value)} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:hidden">
              {mobileNavOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
            </button>
          </>
        )}
        </div>
        {!user && mobileNavOpen && (
          <nav id="mobile-public-navigation" aria-label="Navigation principale" className="mx-auto mt-3 grid max-w-7xl gap-1 border-t border-slate-100 pt-3 sm:hidden">
            <Link to="/" onClick={() => setMobileNavOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Accueil</Link>
            <Link to="/login" onClick={() => setMobileNavOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">Connexion</Link>
            <Link to="/register" onClick={() => setMobileNavOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50">Inscription</Link>
          </nav>
        )}
      </header>
      {user && open && <Sidebar onClose={() => setOpen(false)} returnFocusTo={burger} />}
    </>
  );
}
