import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PageState from "../components/common/PageState";

// Non connecté -> /login ; rôle non autorisé -> /403
export default function ProtectedRoute({ roles }) {
  const { user, authReady } = useAuth();
  if (!authReady) return <PageState loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/403" replace />;
  return <Outlet />;
}
