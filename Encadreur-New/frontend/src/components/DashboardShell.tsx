"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Users, FolderKanban, UserCheck, Send,
  ClipboardCheck, LogOut, Menu, X, GraduationCap,
} from "lucide-react";
import { useEffect, useState } from "react";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: Users },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/select-students", label: "Select Students", icon: UserCheck },
  { href: "/transmissions", label: "Transmissions", icon: Send },
  { href: "/follow-up", label: "Follow-up", icon: ClipboardCheck },
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Encadreur");

  useEffect(() => {
    const token = localStorage.getItem("encadreur_token");
    if (!token) router.replace("/login");
    const user = localStorage.getItem("encadreur_user");
    if (user) setName(JSON.parse(user).fullName || "Encadreur");
  }, [router]);

  const logout = () => {
    localStorage.removeItem("encadreur_token");
    localStorage.removeItem("encadreur_user");
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-950 text-white transition-transform ${open ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
        <div className="flex h-20 items-center gap-3 px-6 border-b border-white/10">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500"><GraduationCap size={22} /></div>
          <div><p className="font-semibold">Gestion des Stages</p><p className="text-xs text-slate-400">Encadreur Portal</p></div>
        </div>
        <nav className="space-y-1 p-4">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${active ? "bg-indigo-500 text-white shadow-lg shadow-indigo-950/30" : "text-slate-300 hover:bg-white/7 hover:text-white"}`}><Icon size={18}/>{item.label}</Link>;
          })}
        </nav>
        <button onClick={logout} className="absolute bottom-5 left-4 right-4 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300 hover:bg-red-500/10 hover:text-red-300"><LogOut size={18}/>Logout</button>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
          <p className="hidden text-sm text-slate-500 sm:block">University Internship Management</p>
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 font-semibold text-indigo-700">{name.charAt(0)}</div><div className="hidden sm:block"><p className="text-sm font-semibold">{name}</p><p className="text-xs text-slate-500">Encadreur</p></div></div>
        </header>
        <main className="p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
