import { Link } from "react-router-dom";
import PageState from "../components/common/PageState";
import useFetch from "../hooks/useFetch";
import { operationsService } from "../features/documents/services/operationsService";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Archive,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  FileText,
  GraduationCap,
  Inbox,
  Landmark,
  RotateCcw,
  Settings,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";

const actions = [
  { title: "Gestion des étudiants", desc: "Créer, modifier, consulter et désactiver les comptes étudiants.", to: "/users/students", icon: GraduationCap, tag: "Comptes" },
  { title: "Gestion des encadrants", desc: "Administrer les comptes des enseignants et encadrants.", to: "/users/teachers", icon: UserRoundCheck, tag: "Comptes" },
  { title: "Responsables", desc:"Gérer les comptes des responsables de stage.",to:"/users/responsables",icon:ShieldCheck,tag:"Sécurité" },
  { title: "Administrateurs", desc: "Ajouter ou modifier les comptes administrateurs.", to: "/users/administrators", icon: ShieldCheck, tag: "Sécurité" },
  { title: "Listes officielles des étudiants", desc: "Importer, vérifier et confirmer les listes étudiantes par année académique.", to: "/students/official-lists", icon: GraduationCap, tag: "Étudiants" },
  { title: "Dossiers des étudiants", desc: "Consulter les documents déposés, vérifier les formulaires et notifier les étudiants.", to: "/documents/review", icon: FileText, tag: "Documents" },
  { title: "Documents à fournir", desc: "Publier les documents requis et leurs modèles PDF pour les étudiants.", to: "/documents/required", icon: FileText, tag: "Documents" },
  { title: "Numérotation et retraits", desc: "Gérer les numéros spéciaux, signatures, retraits et retours des documents.", to: "/documents/tracking", icon: Archive, tag: "Documents" },
  { title: "Offres de stage", desc: "Consulter les offres publiées, filtrer et gérer leur état.", to: "/stages", icon: BriefcaseBusiness, tag: "Stages" },
  { title: "Candidatures", desc: "Suivre toutes les candidatures et leurs décisions.", to: "/applications/all", icon: Inbox, tag: "Stages" },
  { title: "Référentiel académique", desc: "Gérer les départements et consulter les spécialités et promotions existantes.", to: "/academic", icon: Landmark, tag: "Paramètres" },
  { title: "Campagnes de stage", desc: "Consulter l’état de disponibilité de cette fonctionnalité.", to: "/campaigns", icon: CalendarDays, tag: "Paramètres" },
  { title: "Paramètres de la plateforme", desc: "Personnaliser la langue, le thème, les couleurs et les préférences de sécurité.", to: "/settings", icon: Settings, tag: "Configuration" },
  { title: "Statistiques", desc: "Analyser les offres, candidatures, utilisateurs et documents.", to: "/statistics", icon: BarChart3, tag: "Rapports" },
];

function Metric({ label, value, hint, icon }) {
  const Icon = icon;
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{label}</span><Icon aria-hidden="true" className="h-6 w-6 text-indigo-600" /></div>
    <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value ?? "—"}</div>
    <p className="mt-1 text-xs text-slate-500">{hint}</p>
  </div>;
}

export default function AdminDashboard() {
  const stats = useFetch(operationsService.dashboard, []);
  const data = stats.data || {};
  const pending = data.pending_requests == null ? null : Number(data.pending_requests);
  const pendingApps=data.pending_applications==null?null:Number(data.pending_applications);
  const busy = stats.loading;
  const error = stats.error;

  return <div className="space-y-8">
    <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 p-7 text-white shadow-lg md:p-9">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-200">StagePro · Administration</p>
          <h1 className="mt-3 text-3xl font-bold md:text-4xl">Espace administrateur</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-indigo-100 md:text-base">Pilotez la plateforme de gestion des stages depuis un seul espace : comptes, documents, offres, candidatures et paramètres académiques.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/statistics" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-indigo-950 hover:bg-indigo-50">Voir les statistiques <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          <Link to="/users/students" className="rounded-xl border border-white/40 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">Gérer les comptes</Link>
        </div>
      </div>
    </section>

    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-xl font-bold text-slate-900">Vue d'ensemble</h2><p className="mt-1 text-sm text-slate-500">Indicateurs globaux de la plateforme</p></div><span className="text-xs text-slate-400">Actualisation à l'ouverture de la page</span></div>
      <PageState loading={busy} error={error}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Total étudiants" value={data.students ?? "—"} hint="Comptes étudiants" icon={GraduationCap} />
          <Metric label="Total encadrants" value={data.supervisors ?? "—"} hint="Comptes encadrants" icon={UserRoundCheck} />
          <Metric label="Numéros disponibles" value={data.available ?? "—"} hint="Fiches encore disponibles" icon={FileText} />
          <Metric label="Documents distribués" value={data.distributed ?? "—"} hint="Attributions enregistrées" icon={Inbox} />
          <Metric label="Documents retournés" value={data.returned ?? "—"} hint="Numéros définitivement clos" icon={RotateCcw} />
          <Metric label="Documents détenus" value={data.held ?? "—"} hint="Documents non encore restitués" icon={Archive} />
          <Metric label="Dossiers déposés" value={data.documents ?? "—"} hint="Documents transmis par les étudiants" icon={BriefcaseBusiness} />
          <Metric label="Demandes en attente" value={pending} hint="Listes d’étudiants à traiter" icon={CalendarDays} />
        </div>
      </PageState>
    </section>

    <section>
      <div className="mb-4"><h2 className="text-xl font-bold text-slate-900">Centre de gestion</h2><p className="mt-1 text-sm text-slate-500">Toutes les fonctionnalités accessibles à l'administrateur</p></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {actions.map((item) => <Link key={item.to} to={item.to} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
          <div className="flex items-start justify-between gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><item.icon aria-hidden="true" className="h-6 w-6" /></span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{item.tag}</span></div>
          <h3 className="mt-4 font-bold text-slate-900 group-hover:text-indigo-700">{item.title}</h3>
          <p className="mt-2 min-h-12 text-sm leading-5 text-slate-500">{item.desc}</p>
          <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">Ouvrir la gestion <ArrowRight aria-hidden="true" className="h-4 w-4 transition group-hover:translate-x-1" /></span>
        </Link>)}
      </div>
    </section>

    <section>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><div className="flex items-center gap-3"><Clock3 aria-hidden="true" className="h-7 w-7 shrink-0 text-amber-700" /><div><h3 className="font-bold text-amber-950">Candidatures à examiner</h3><p className="text-sm text-amber-800">{pendingApps == null ? "Statistique indisponible" : `${pendingApps} candidature(s) en attente`}</p></div></div><Link to="/applications/all" className="mt-4 inline-block text-sm font-semibold text-amber-900 underline underline-offset-4">Consulter les candidatures</Link></div>
    </section>
  </div>;
}
