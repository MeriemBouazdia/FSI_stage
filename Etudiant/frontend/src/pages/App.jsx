import React, { useState, useEffect } from "react";
import { translations } from "../translations";
import AppRoutes from "../routes/AppRoutes";
import { getSession, logout, goToLogin, goToWorkspace } from "../../../../shared/auth-client.mjs";
import "../styles/global.css";
import "../styles/home.css";
import "../styles/auth.css";
import "../styles/dashboard.css";
import "../styles/student.css";
import "../styles/studentDashboard.css";
import "../styles/studentDocuments.css";
import "../styles/studentTracking.css";

function normalizeStudentUser(user) {
  return {
    ...user,
    full_name: user?.full_name || user?.nom || '',
    student_id: user?.student_id || user?.studentId,
    student_number: user?.student_number || user?.matricule || '',
    study_level: user?.study_level || user?.niveau || '',
    academic_year: user?.academic_year || user?.anneeAcademique || '',
    specialty: user?.specialty || user?.specialite || '',
    department_name: user?.department_name || user?.departement || '',
    phone: user?.phone || user?.telephone || '',
  };
}

export default function App() {
  const [lang, setLang] = useState(() => {
    const saved=localStorage.getItem("appLang");return Object.hasOwn(translations,saved)?saved:"fr";
  });

  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("appDarkMode");
    return savedTheme === "true";
  });

  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading,setAuthLoading]=useState(true);
  useEffect(() => {
    localStorage.setItem("appLang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    localStorage.setItem("appDarkMode", JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add("dark");
      document.body.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
      document.body.classList.remove("dark");
    }
  }, [darkMode]);

  useEffect(()=>{
    let active=true;
    const unauthorized=()=>goToLogin();
    window.addEventListener('fsi:unauthorized',unauthorized);
    getSession().then(user=>{
      if(!active)return;
      if(user.dbRole!=="STUDENT")return goToWorkspace(user);
      setCurrentUser(normalizeStudentUser(user));
      setAuthLoading(false);
    }).catch(()=>{if(active)goToLogin()});
    return ()=>{active=false;window.removeEventListener('fsi:unauthorized',unauthorized)};
  },[]);
  const handleLogout=async()=>{try{await logout();goToLogin();}catch{window.alert("Déconnexion impossible. Réessayez.");}};

  const activePrimary = "var(--cyan-primary, #0d9488)";

  return (
    <div
      className={`app-root ${darkMode ? "dark" : "light"}`}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <div
        className="global-floating-controls"
        style={{
          position: "fixed",
          bottom: "20px",
          right: "20px",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: darkMode ? "#0f172a" : "#ffffff",
          color: darkMode ? "#f1f5f9" : "#0f172a",
          padding: "8px 14px",
          borderRadius: "30px",
          boxShadow: darkMode
            ? "0 6px 24px rgba(0, 0, 0, 0.55)"
            : "0 6px 20px rgba(13, 148, 136, 0.18)",
          border: darkMode
            ? "1px solid rgba(255, 255, 255, 0.14)"
            : "1px solid rgba(13, 148, 136, 0.25)",
        }}
      >
        <div className="lang-group" style={{ display: "flex", gap: "4px" }}>
          {["fr", "ar", "en"].map((code) => {
            const isSelected = lang === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                style={{
                  background: isSelected ? activePrimary : "transparent",
                  color: isSelected
                    ? "#ffffff"
                    : darkMode
                    ? "#f1f5f9"
                    : "#1e293b",
                  border: "none",
                  padding: "5px 10px",
                  borderRadius: "15px",
                  cursor: "pointer",
                  fontSize: "0.82rem",
                  fontWeight: "700",
                  transition: "all 0.2s",
                }}
              >
                {code.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div
          style={{
            width: "1px",
            height: "20px",
            background: darkMode
              ? "rgba(255, 255, 255, 0.16)"
              : "rgba(15, 23, 42, 0.15)",
            margin: "0 4px",
          }}
        ></div>

        <button
          type="button"
          onClick={() => setDarkMode((prev) => !prev)}
          style={{
            background: darkMode
              ? "rgba(255, 255, 255, 0.08)"
              : "rgba(13, 148, 136, 0.1)",
            border: "none",
            cursor: "pointer",
            fontSize: "1.1rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "5px 8px",
            borderRadius: "50%",
            transition: "all 0.2s",
          }}
          title="Changer le mode d'affichage"
          aria-label="Changer le mode d'affichage"
        >
          {darkMode ? "☀️" : "🌙"}
        </button>
      </div>

      <AppRoutes
        authLoading={authLoading}
        view="dashboard"
        currentUser={currentUser}
        t={translations[lang]}
        lang={lang}
        setLang={setLang}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onNavigate={goToLogin}
        onLoginSuccess={goToWorkspace}
        onLogout={handleLogout}
      />
    </div>
  );
}