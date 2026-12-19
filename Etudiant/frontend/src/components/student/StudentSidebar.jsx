import React from 'react';
import {
  LayoutDashboard,
  FileText,
  FolderUp,
  Route,
  UserCircle,
  LogOut,
  GraduationCap,
  X,
  Download,
} from 'lucide-react';

export default function StudentSidebar({
  activeTab = 'dashboard',
  onSelectTab,
  onLogout,
  studentName = 'Étudiant',
  studentMatricule = '',
  darkMode = false,
  isOpen = false,
  onClose,
  lang = 'fr',
  t = {},
}) {
  const navLabels = t?.studentUI?.nav || {};
  const ui = t?.studentUI || {};
  const menuItems = [
    { key: 'dashboard', label: navLabels.dashboard || 'Tableau de bord', icon: LayoutDashboard },
    { key: 'documents', label: navLabels.documents || 'Mes documents', icon: FileText },
    { key: 'withdrawal', label: navLabels.withdrawal || 'Retirer les documents', icon: Download },
    { key: 'upload', label: navLabels.upload || 'Déposer les documents signés', icon: FolderUp },
    { key: 'tracking', label: navLabels.tracking || 'Suivi de mon dossier', icon: Route },
    { key: 'profile', label: navLabels.profile || 'Mon profil', icon: UserCircle },
  ];

  const handleSelect = (key) => {
    if (typeof onSelectTab === 'function') {
      onSelectTab(key);
    }
    if (typeof onClose === 'function') {
      onClose();
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="student-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`student-sidebar ${darkMode ? 'dark' : ''} ${
          isOpen ? 'open' : ''
        }`}
        aria-label={
          lang === 'ar'
            ? 'القائمة الرئيسية للطالب'
            : lang === 'en'
            ? 'Student main menu'
            : 'Menu principal étudiant'
        }
      >
        <div className="sidebar-brand">
          <div className="sidebar-brand-left">
            <div className="sidebar-logo-box">
              <GraduationCap size={22} />
            </div>
            <div>
              <span className="sidebar-app-title">
                {ui.brandTitle || 'Gestion des Stages'}
              </span>
              <span className="sidebar-app-subtitle">
                {ui.spaceTitle || 'Espace Étudiant'}
              </span>
            </div>
          </div>

          {typeof onClose === 'function' && (
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label={
                lang === 'ar'
                  ? 'إغلاق القائمة'
                  : lang === 'en'
                  ? 'Close menu'
                  : 'Fermer le menu'
              }
            >
              <X size={20} />
            </button>
          )}
        </div>

        <div className="sidebar-student-badge">
          <div className="sidebar-avatar">
            {String(studentName || 'E')
              .trim()
              .charAt(0)
              .toUpperCase()}
          </div>
          <div className="sidebar-student-meta">
            <div className="sidebar-student-name" title={studentName}>
              {studentName}
            </div>
            {studentMatricule && (
              <div className="sidebar-student-matricule">
                Matricule : {studentMatricule}
              </div>
            )}
          </div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.key)}
                aria-current={isActive ? 'page' : undefined}
              >
                <IconComponent size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        <a className="sidebar-nav-item" href="/stages">{lang==="ar"?"عروض التربص":lang==="en"?"Internship offers":"Offres de stage"}</a><a className="sidebar-nav-item" href="/applications">{lang==="ar"?"طلباتي":lang==="en"?"My applications":"Mes candidatures"}</a><a className="sidebar-nav-item" href="/reports">{lang==="ar"?"تقاريري":lang==="en"?"My reports":"Mes rapports"}</a><a className="sidebar-nav-item" href="/evaluation">{lang==="ar"?"تقييمي":lang==="en"?"My evaluation":"Mon évaluation"}</a></nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={onLogout}
          >
            <LogOut size={18} />
            <span>{t?.logout || 'Déconnexion'}</span>
          </button>
        </div>
      </aside>
    </>
  );
}