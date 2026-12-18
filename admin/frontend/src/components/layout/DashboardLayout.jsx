import { Outlet } from "react-router-dom";
import Navbar from "../common/Navbar";

// Espace connecté : barre du haut et menu latéral.
export default function DashboardLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 p-6"><Outlet /></main>
    </div>
  );
}
