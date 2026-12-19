import { Route, Routes, Navigate } from "react-router-dom";
import UsersManager from "../features/users/components/UsersManager";
import ResponsableDashboard from "../../../../Responsable/frontend/src/ResponsableDashboard";
import { useAuth } from "../context/AuthContext";
import { destination } from "../../../../shared/auth-client.mjs";
import { useEffect } from "react";
import ProtectedRoute from "./ProtectedRoute";
import MainLayout from "../components/layout/MainLayout";
import DashboardLayout from "../components/layout/DashboardLayout";
import Home from "../pages/Home";
import Dashboard from "../pages/Dashboard";
import NotFound from "../pages/NotFound";
import Unauthorized from "../pages/Unauthorized";
import LoginPage from "../features/auth/pages/LoginPage";
import RegisterPage from "../features/auth/pages/RegisterPage";
import ProfilePage from "../features/auth/pages/ProfilePage";
import StudentsPage from "../features/users/pages/StudentsPage";
import TeachersPage from "../features/users/pages/TeachersPage";
import AdministratorsPage from "../features/users/pages/AdministratorsPage";
import StagesPage from "../features/stages/pages/StagesPage";
import StageDetailsPage from "../features/stages/pages/StageDetailsPage";
import CreateStagePage from "../features/stages/pages/CreateStagePage";
import MyApplicationsPage from "../features/applications/pages/MyApplicationsPage";
import MyStudentsPage from "../features/supervision/pages/MyStudentsPage";
import MyInternshipPage from "../features/supervision/pages/MyInternshipPage";
import ReportsPage from "../features/reports/pages/ReportsPage";
import SupervisorReportsPage from "../features/reports/pages/SupervisorReportsPage";
import EvaluatePage from "../features/evaluations/pages/EvaluatePage";
import MyEvaluationPage from "../features/evaluations/pages/MyEvaluationPage";
import NotificationsPage from "../features/notifications/pages/NotificationsPage";
import StudentDocumentsPage from "../features/documents/pages/StudentDocumentsPage";
import AdminDocumentsPage from "../features/documents/pages/AdminDocumentsPage";
import RequiredDocumentsAdminPage from "../features/documents/pages/RequiredDocumentsAdminPage";
import AdminApplicationsPage from "../features/applications/pages/AdminApplicationsPage";
import StudentDetailPage from "../features/supervision/pages/StudentDetailPage";
import AcademicPage from "../features/academic/pages/AcademicPage";
import CampaignsPage from "../features/campaigns/pages/CampaignsPage";
import StatisticsPage from "../features/statistics/pages/StatisticsPage";
import SettingsPage from "../features/settings/pages/SettingsPage";
import DocumentTrackingPage from "../features/documents/pages/DocumentTrackingPage";
import InternshipRequestsPage from "../features/supervision/pages/InternshipRequestsPage";
import OfficialStudentListsPage from "../features/students/pages/OfficialStudentListsPage";

const ALL = ["etudiant", "encadrant", "admin","responsable"];
function WorkspaceRedirect() {
  const {user}=useAuth();
  const path=destination(user);
  useEffect(()=>{if(user&&["STUDENT","SUPERVISOR"].includes(user.dbRole)) window.location.replace(path)},[user,path]);
  return ["ADMIN","RESPONSABLE"].includes(user?.dbRole)?<Navigate to={path} replace/>:null;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/403" element={<Unauthorized />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route element={<ProtectedRoute roles={ALL} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<WorkspaceRedirect />} />
          <Route element={<ProtectedRoute roles={["admin"]} />}><Route path="/admin/dashboard" element={<Dashboard />} /></Route>
          <Route element={<ProtectedRoute roles={["responsable"]} />}><Route path="/responsable/dashboard" element={<ResponsableDashboard />} /></Route>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          <Route element={<ProtectedRoute roles={["etudiant", "admin","responsable"]} />}>
            <Route path="/stages" element={<StagesPage />} />
            <Route path="/stages/:id" element={<StageDetailsPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={["etudiant"]} />}>
            <Route path="/applications" element={<MyApplicationsPage />} />
            <Route path="/my-internship" element={<MyInternshipPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/documents" element={<StudentDocumentsPage />} />
            <Route path="/evaluation" element={<MyEvaluationPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={["admin","responsable"]} />}>
            <Route path="/applications/all" element={<AdminApplicationsPage />} />
            <Route path="/stages/new" element={<CreateStagePage />} />
            <Route path="/stages/:id/edit" element={<CreateStagePage />} />
          </Route>

          <Route element={<ProtectedRoute roles={["admin", "encadrant"]} />}>
            <Route path="/internship-requests" element={<InternshipRequestsPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={["encadrant"]} />}>
            <Route path="/supervision/students" element={<MyStudentsPage />} />
            <Route path="/supervision/reports" element={<SupervisorReportsPage />} />
            <Route path="/supervision/students/:etudiantId" element={<StudentDetailPage />} />
            <Route path="/evaluations/:etudiantId" element={<EvaluatePage />} />
          </Route>

          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="/users/students" element={<StudentsPage />} />
            <Route path="/users/teachers" element={<TeachersPage />} />
            <Route path="/users/responsables" element={<UsersManager role="responsable" title="Responsables"/>} />
            <Route path="/users/administrators" element={<AdministratorsPage />} />
            <Route path="/students/official-lists" element={<OfficialStudentListsPage />} />
            <Route path="/documents/review" element={<AdminDocumentsPage />} />
            <Route path="/documents/required" element={<RequiredDocumentsAdminPage />} />
            <Route path="/documents/tracking" element={<DocumentTrackingPage />} />
            <Route path="/academic" element={<AcademicPage />} />
            <Route path="/campaigns" element={<CampaignsPage />} />
            <Route path="/statistics" element={<StatisticsPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
