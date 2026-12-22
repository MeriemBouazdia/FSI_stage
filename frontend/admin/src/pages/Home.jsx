import {usePortalPreferences} from "../features/auth/portalText";
import PortalControls from "../features/auth/components/PortalControls";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  ClipboardList,
  FileCheck2,
  FileText,
  GraduationCap,
  Landmark,
  LibraryBig,
  RotateCcw,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const SPACES = [
 {title:"Responsable",icon:Landmark,description:["Consulter les indicateurs de coordination des stages."]},
  {
    title: "Étudiant",
    icon: GraduationCap,
    description: [
      "Consulter son dossier.",
      "Suivre ses démarches de stage.",
      "Consulter les informations relatives à ses documents.",
    ],
  },
  {
    title: "Encadrant",
    icon: UserRoundCheck,
    description: [
      "Consulter les étudiants affectés.",
      "Suivre les dossiers des étudiants.",
      "Consulter les informations de suivi et signaler les situations à l'administration.",
    ],
  },
  {
    title: "Administrateur",
    icon: ShieldCheck,
    description: [
      "Gérer les comptes étudiants et encadrants.",
      "Gérer les documents de stage et leurs numéros spéciaux.",
      "Enregistrer les retraits et les retours.",
      "Suivre les opérations administratives.",
    ],
  },
];

const STEPS = [
  { title: "Inscription de l'étudiant", icon: GraduationCap },
  { title: "Gestion du dossier", icon: ClipboardList },
  { title: "Attribution du numéro spécial", icon: FileText },
  { title: "Retrait du document", icon: FileCheck2 },
  { title: "Suivi du stage", icon: BookOpenCheck },
  { title: "Restitution du document à l'administration", icon: RotateCcw },
];

export default function Home() {
  const { user } = useAuth();
  const prefs=usePortalPreferences(),{t}=prefs;
  if(prefs.lang!=="fr")return <section className="mx-auto max-w-5xl space-y-8 py-16"><PortalControls {...prefs}/><h1 className="text-5xl font-bold text-teal-700">{t.title}</h1><p className="text-xl">{t.desc}</p><div className="flex gap-4"><Link className="rounded bg-slate-900 p-4 text-white" to={user?"/dashboard":"/login"}>{t.submit}</Link>{!user&&<Link className="rounded border p-4" to="/register">{t.register}</Link>}</div></section>;
  return (
    <div className="mx-auto max-w-7xl space-y-20 py-8 sm:py-12 lg:space-y-28 lg:py-16">
      <PortalControls {...prefs}/>
      <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-800">
            <Landmark aria-hidden="true" className="h-4 w-4" />
            StagePro · Gestion des stages
          </div>
          <div className="space-y-5">
            <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
              Gestion des stages universitaires,{" "}
              <span className="text-teal-700">simplifiée.</span>
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Une plateforme numérique pour centraliser les démarches administratives,
              organiser les documents de stage et assurer le suivi des étudiants.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Accéder à mon espace <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Se connecter <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:bg-teal-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  Créer un compte
                </Link>
              </>
            )}
          </div>
          <a href="#parcours" className="inline-flex items-center gap-2 pt-1 text-sm font-semibold text-slate-500 transition hover:text-teal-700">
            Découvrir le parcours <ArrowDown aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>

        <div aria-label="Illustration de gestion documentaire universitaire" role="img" className="relative mx-auto w-full max-w-xl">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-teal-100 via-sky-50 to-indigo-100 blur-2xl" />
          <div className="relative overflow-hidden rounded-[2rem] border border-white bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 p-6 shadow-2xl shadow-slate-900/15 sm:p-9">
            <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
            <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full border border-white/10" />
            <div className="relative flex items-center justify-between">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-400/15 text-teal-200">
                <LibraryBig aria-hidden="true" className="h-6 w-6" />
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
                Espace universitaire
              </span>
            </div>
            <div className="relative mt-9 grid grid-cols-[1fr_auto] items-center gap-4">
              <div>
                <p className="text-sm font-medium text-teal-200">Un dossier, un parcours clair</p>
                <p className="mt-2 text-2xl font-semibold leading-snug text-white sm:text-3xl">
                  Les démarches de stage, réunies au même endroit.
                </p>
              </div>
              <div className="hidden h-24 w-24 items-center justify-center rounded-3xl border border-white/10 bg-white/5 sm:flex">
                <FileText aria-hidden="true" className="h-12 w-12 text-teal-200" strokeWidth={1.3} />
              </div>
            </div>
            <div className="relative mt-8 grid grid-cols-3 gap-3">
              {[
                { label: "Dossier", icon: ClipboardList },
                { label: "Documents", icon: FileCheck2 },
                { label: "Suivi", icon: BadgeCheck },
              ].map(({ label, icon: Icon }) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.06] p-3 text-center sm:p-4">
                  <Icon aria-hidden="true" className="mx-auto h-5 w-5 text-teal-200 sm:h-6 sm:w-6" />
                  <p className="mt-2 text-xs font-medium text-slate-200 sm:text-sm">{label}</p>
                </div>
              ))}
            </div>
            <div className="relative mt-5 flex items-center gap-3 rounded-2xl border border-teal-300/15 bg-teal-300/[0.08] p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-300/15 text-teal-200">
                <BadgeCheck aria-hidden="true" className="h-5 w-5" />
              </span>
              <p className="text-sm leading-5 text-slate-200">
                Une coordination simple entre étudiants, encadrants et administration.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="espaces" className="space-y-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-teal-700">Une plateforme pour chacun</p>
          <h2 id="espaces" className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Un espace pour chaque acteur
          </h2>
          <p className="mt-3 text-slate-600">Les bons outils pour accompagner chaque étape du suivi administratif.</p>
        </div>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {SPACES.map(({ title, icon: Icon, description }, index) => (
            <li
              key={title}
              className="group rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-200 hover:shadow-xl hover:shadow-slate-900/[0.06] sm:p-7"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${index === 1 ? "bg-sky-50 text-sky-800" : "bg-teal-50 text-teal-800"} transition group-hover:scale-105`}>
                <Icon aria-hidden="true" className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-xl font-bold text-slate-900">{title}</h3>
              <ul className="mt-4 space-y-3">
                {description.map((item) => (
                  <li key={item} className="flex gap-3 text-sm leading-6 text-slate-600">
                    <BadgeCheck aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-teal-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section id="parcours" aria-labelledby="parcours-titre" className="space-y-8 rounded-[2rem] bg-slate-950 px-5 py-10 text-white sm:px-10 sm:py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-teal-300">Du dossier au retour du document</p>
          <h2 id="parcours-titre" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Le parcours du stage, étape par étape</h2>
          <p className="mt-3 text-slate-300">Un suivi administratif structuré, de l'inscription à la restitution du document.</p>
        </div>
        <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(({ title, icon: Icon }, index) => (
            <li key={title} className="relative flex min-h-28 items-start gap-4 rounded-2xl border border-white/10 bg-white/[0.05] p-5 transition hover:border-teal-300/40 hover:bg-white/[0.08]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-300/10 text-teal-200">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">Étape 0{index + 1}</p>
                <p className="mt-1.5 font-semibold leading-6 text-white">{title}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
