import React, { useMemo } from 'react';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import StudentDashboard from '../pages/student/StudentDashboard';
import { createStudentApi } from '../services/studentApi';

export default function AppRoutes({
  authLoading,
  view,
  currentUser,
  t,
  lang,
  setLang,
  darkMode,
  setDarkMode,
  onNavigate,
  onLoginSuccess,
  onLogout,
}) {
  const studentApi = useMemo(() => createStudentApi(currentUser), [currentUser]);

  if (authLoading) {
    return <div className="student-loading-box" role="status">Vérification de la session...</div>;
  }

  if (view === 'home') {
    return (
      <HomePage
        t={t}
        lang={lang}
        setLang={setLang}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onNavigate={onNavigate}
      />
    );
  }
  if (view === 'login') {
    return (
      <LoginPage
        t={t}
        lang={lang}
        darkMode={darkMode}
        onLoginSuccess={onLoginSuccess}
        onNavigate={onNavigate}
      />
    );
  }
  if (view === 'dashboard' && currentUser) {
    if (currentUser.role === 'etudiant') {
      return (
        <StudentDashboard
          user={currentUser}
          t={t}
          lang={lang}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((previous) => !previous)}
          onLogout={onLogout}
          api={studentApi}
        />
      );
    }
    return <LoginPage t={t} onLoginSuccess={onLoginSuccess} onNavigate={onNavigate} />;
  }

  return (
    <HomePage
      t={t}
      lang={lang}
      setLang={setLang}
      darkMode={darkMode}
      setDarkMode={setDarkMode}
      onNavigate={onNavigate}
    />
  );
}