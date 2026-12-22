import React, { useState } from 'react';
import { Menu, Bell, Sun, Moon, CheckCheck } from 'lucide-react';

const TAB_HEADERS = {
  dashboard: {
    title: 'Tableau de bord étudiant',
    subtitle: 'Vue d’ensemble de votre dossier de stage, des dates clés et des notifications.',
  },
  documents: {
    title: 'Mes documents',
    subtitle: 'Consultez et téléchargez les documents administratifs de stage au format PDF.',
  },
  withdrawal: {
    title: 'Retirer les documents',
    subtitle: 'Demandez votre numéro de dossier et confirmez la réception des documents.',
  },
  upload: {
    title: 'Déposer les documents signés',
    subtitle: 'Importez vos documents remplis et signés au format PDF pour validation.',
  },
  tracking: {
    title: 'Suivi de mon dossier',
    subtitle: 'Consultez l’avancement détaillé de votre dossier étape par étape.',
  },
  profile: {
    title: 'Mon profil',
    subtitle: 'Informations académiques et coordonnées de votre compte étudiant.',
  },
};

export default function StudentHeader({
  activeTab = 'dashboard',
  notifications = [],
  onMarkAllRead,
  onOpenMenu,
  darkMode = false,
  onToggleDarkMode,
  lang = 'fr',
  t = {},
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  const navLabels = t?.studentUI?.nav || {};
  const subtitles = t?.studentUI?.subtitles || {};
  const headerInfo = {
    title:
      activeTab === 'dashboard' ? navLabels.dashboard :
      activeTab === 'documents' ? navLabels.documents :
      activeTab === 'withdrawal' ? navLabels.withdrawal :
      activeTab === 'upload' ? navLabels.upload :
      activeTab === 'tracking' ? navLabels.tracking :
      navLabels.profile,
    subtitle:
      activeTab === 'dashboard' ? subtitles.dashboard :
      activeTab === 'documents' ? subtitles.documents :
      activeTab === 'withdrawal' ? subtitles.withdrawal :
      activeTab === 'upload' ? subtitles.upload :
      activeTab === 'tracking' ? subtitles.tracking :
      subtitles.profile,
  };
  const unreadCount = Array.isArray(notifications)
    ? notifications.filter((item) => !item.is_read && !item.read).length
    : 0;

  const handleToggleNotifications = () => {
    setShowNotifications((prev) => !prev);
  };

  return (
    <header className={`student-header ${darkMode ? 'dark' : ''}`}>
      <div className="student-header-left">
        {typeof onOpenMenu === 'function' && (
          <button
            type="button"
            className="header-menu-btn"
            onClick={onOpenMenu}
            aria-label={
              lang === 'ar'
                ? 'فتح القائمة'
                : lang === 'en'
                ? 'Open menu'
                : 'Ouvrir le menu'
            }
          >
            <Menu size={22} />
          </button>
        )}

        <div>
          <h1 className="student-page-title">{headerInfo.title}</h1>
          <p className="student-page-subtitle">{headerInfo.subtitle}</p>
        </div>
      </div>

      <div className="student-header-right">
        {typeof onToggleDarkMode === 'function' && (
          <button
            type="button"
            className="header-icon-btn"
            onClick={onToggleDarkMode}
            title={darkMode ? (t?.darkToLight || 'Passer en mode clair') : (t?.lightToDark || 'Passer en mode sombre')}
            aria-label={darkMode ? (t?.darkToLight || 'Passer en mode clair') : (t?.lightToDark || 'Passer en mode sombre')}
          >
            {darkMode ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        )}

        <div className="header-notifications-wrapper">
          <button
            type="button"
            className="header-icon-btn"
            onClick={handleToggleNotifications}
            aria-label={t?.studentUI?.notifications?.title || 'Notifications importantes'}
            aria-expanded={showNotifications}
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
          </button>

          {showNotifications && (
            <div
              className="notifications-popover"
              role="region"
              aria-label={t?.studentUI?.notifications?.title || 'Notifications'}
            >
              <div className="notifications-popover-header">
                <strong>{t?.studentUI?.notifications?.title || 'Notifications importantes'}</strong>
                {unreadCount > 0 && typeof onMarkAllRead === 'function' && (
                  <button
                    type="button"
                    className="mark-read-btn"
                    onClick={onMarkAllRead}
                  >
                    <CheckCheck size={14} />
                    <span>{t?.studentUI?.notifications?.markAllRead || 'Tout marquer lu'}</span>
                  </button>
                )}
              </div>

              {!Array.isArray(notifications) || notifications.length === 0 ? (
                <p className="notifications-empty">
                  Aucune notification importante pour le moment.
                </p>
              ) : (
                <ul className="notifications-popover-list">
                  {notifications.slice(0, 5).map((notif, idx) => {
                    const id = notif.notification_id ?? notif.id ?? idx;
                    const isUnread = !notif.is_read && !notif.read;
                    return (
                      <li
                        key={id}
                        className={`notification-popover-item ${isUnread ? 'unread' : ''}`}
                      >
                        <div className="notif-item-title">
                          {notif.title || 'Notification'}
                        </div>
                        <div className="notif-item-msg">
                          {notif.message || notif.body || ''}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}