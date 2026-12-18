import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Upload,
  GitCommitHorizontal,
  Bell,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Hash,
  Mail,
  Phone,
  FolderKanban,
  Activity,
  CalendarCheck,
  CalendarClock,
  Check,
  FilePlus2,
} from 'lucide-react';
import StudentSidebar from '../../components/student/StudentSidebar';
import StudentHeader from '../../components/student/StudentHeader';
import StudentDocuments from './StudentDocuments';
import StudentUploadDocuments from './StudentUploadDocuments';
import StudentTracking from './StudentTracking';
import StudentProfile from './StudentProfile';
import StudentWithdrawal from './StudentWithdrawal';

function normalizeStudyLevel(rawLevel) {
  const val = String(rawLevel || '').trim().toUpperCase();
  if (!val) return '';
  if (
    val.includes('MASTER') ||
    val.includes('MASTÈRE') ||
    val.includes('MASTERE') ||
    val.startsWith('M')
  ) {
    return 'MASTER';
  }
  if (val.includes('LICENCE') || val.startsWith('L')) {
    return 'LICENCE';
  }
  return String(rawLevel).trim();
}

function formatDateValue(value, uiLang = 'fr') {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const locale = uiLang === 'ar' ? 'ar-DZ' : uiLang === 'en' ? 'en-GB' : 'fr-FR';
  return parsed.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function StudentDashboard({
  user = null,
  t = {},
  lang = 'fr',
  darkMode = false,
  onLogout,
  onToggleDarkMode,
  api = null,
}) {
  const ui = t?.studentUI || {};
  const navLabels = ui.nav || {};
  const subtitlesMap = ui.subtitles || {};
  const quickLabels = ui.quickActions || {};
  const kpiLabels = ui.kpis || {};
  const notifLabels = ui.notifications || {};

  const initialLevel = normalizeStudyLevel(
    user?.study_level || user?.level || user?.cycle
  );

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const [studentProfile, setStudentProfile] = useState(() => ({
    full_name:
      user?.full_name ||
      user?.fullName ||
      [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
      user?.name ||
      t?.student ||
      'Étudiant',
    student_number:
      user?.student_number || user?.matricule || user?.student_code || 'Non renseigné',
    email: user?.email || '',
    phone: user?.phone || '',
    study_level: initialLevel,
    specialty: user?.specialty || user?.specialite || '',
    academic_year: user?.academic_year || user?.anneeAcademique || '',
    group_name: user?.group_name || user?.groupe || '',
  }));

  const [dossiers, setDossiers] = useState([]);
  const [activeDossier, setActiveDossier] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [internships, setInternships] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadDashboardData = useCallback(
    async (isManualRefresh = false) => {
      if (!api) return;

      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      let resolvedLevel = studentProfile.study_level;

      try {
        const results = await Promise.allSettled([
          typeof api.getProfile === 'function' ? api.getProfile() : Promise.resolve(null),
          typeof api.getDossiers === 'function' ? api.getDossiers() : Promise.resolve(null),
          typeof api.getDocuments === 'function' ? api.getDocuments() : Promise.resolve(null),
          typeof api.getNotifications === 'function' ? api.getNotifications() : Promise.resolve(null),
          typeof api.getSubmissions === 'function' ? api.getSubmissions() : Promise.resolve(null),
          typeof api.getInternships === 'function' ? api.getInternships() : Promise.resolve(null),
        ]);

        const [profileRes, dossiersRes, docsRes, notifsRes, subsRes, internshipsRes] = results;

        if (profileRes.status === 'fulfilled' && profileRes.value) {
          const p = profileRes.value?.profile || profileRes.value?.data || profileRes.value;
          if (p && typeof p === 'object') {
            resolvedLevel = normalizeStudyLevel(
              p.study_level || p.level || p.cycle || resolvedLevel
            );
            setStudentProfile((prev) => ({
              ...prev,
              ...p,
              study_level: resolvedLevel,
              full_name:
                p.full_name ||
                p.fullName ||
                [p.first_name, p.last_name].filter(Boolean).join(' ') ||
                p.nom ||
                prev.full_name,
              student_number:
                p.student_number || p.matricule || prev.student_number,
              email: p.email || prev.email,
              phone: p.phone ?? prev.phone,
              specialty:
                p.specialty || p.specialite || p.department_name || p.departement || prev.specialty,
              academic_year:
                p.academic_year || p.anneeAcademique || prev.academic_year,
            }));
          }
        }

        let currentDossierObj = null;
        if (dossiersRes.status === 'fulfilled' && dossiersRes.value) {
          const list = Array.isArray(dossiersRes.value)
            ? dossiersRes.value
            : dossiersRes.value?.dossiers || dossiersRes.value?.data || [];
          setDossiers(list);
          currentDossierObj =
            dossiersRes.value?.activeDossier ||
            list.find((d) => d.is_active) ||
            list[0] ||
            null;
          setActiveDossier(currentDossierObj);
        }

        if (docsRes.status === 'fulfilled' && docsRes.value) {
          const docList = Array.isArray(docsRes.value)
            ? docsRes.value
            : docsRes.value?.documents || docsRes.value?.data || [];
          setDocuments(docList);
        } else {
          setDocuments([]);
        }

        if (notifsRes.status === 'fulfilled' && notifsRes.value) {
          const notifList = Array.isArray(notifsRes.value)
            ? notifsRes.value
            : notifsRes.value?.notifications || notifsRes.value?.data || [];
          setNotifications(notifList);
        }

        if (subsRes.status === 'fulfilled' && subsRes.value) {
          const subList = Array.isArray(subsRes.value)
            ? subsRes.value
            : subsRes.value?.submissions || subsRes.value?.data || [];
          setSubmissions(subList);
        }

        if (internshipsRes.status === 'fulfilled' && internshipsRes.value) {
          setInternships(
            Array.isArray(internshipsRes.value)
              ? internshipsRes.value
              : internshipsRes.value?.internships || []
          );
        }

        if (results.some((result) => result.status === 'rejected')) {
          showToast(
            'error',
            t?.studentUI?.pages?.dashboardError ||
            'Certaines informations ne sont pas disponibles. Actualisez la page ou réessayez plus tard.'
          );
        }
      } catch (err) {
        showToast(
          'error',
          err?.response?.data?.message ||
            err?.message ||
            t?.studentUI?.pages?.dataLoadError ||
            'Erreur lors du chargement des données étudiant.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, studentProfile.study_level, showToast]
  );

  useEffect(() => {
    loadDashboardData(false);
  }, [loadDashboardData]);

  const handleDownloadDocument = async (doc) => {
    if (typeof api?.downloadDocument === 'function') {
      return api.downloadDocument(doc);
    }
    throw new Error(
      t?.studentUI?.pages?.downloadUnavailable ||
      'Le service de téléchargement est indisponible.'
    );
  };

  const handleUploadSignedDocument = async ({ documentId, file }) => {
    if (typeof api?.uploadSignedDocument === 'function') {
      const selectedDocument = documents.find(
        (item) => String(item.id) === String(documentId)
      );
      const code = String(selectedDocument?.code || selectedDocument?.category || '')
        .trim()
        .toLowerCase();
      if (!['convention', 'engagement', 'attestation', 'rapport'].includes(code)) {
        throw new Error(
          t?.studentUI?.pages?.uploadTypeError ||
          'Ce type de document ne peut pas être déposé via le service actuel.'
        );
      }
      return api.uploadSignedDocument({ documentCode: code, file });
    }
    throw new Error(
      t?.studentUI?.pages?.uploadUnavailable ||
      'Le service de dépôt est indisponible.'
    );
  };

  const handleUploadSuccess = (record) => {
    setSubmissions((previous) => [
      record,
      ...previous.filter((item) => item.id !== record.id),
    ]);
  };

  const handleMarkNotificationRead = async (notifId) => {
    if (typeof api?.markNotificationRead !== 'function') return;
    try {
      await api.markNotificationRead(notifId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      showToast(
        'error',
        error.message ||
          t?.studentUI?.pages?.notificationReadError ||
          'Impossible de modifier la notification.'
      );
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    if (typeof api?.markAllNotificationsRead !== 'function') return;
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (error) {
      showToast(
        'error',
        error.message ||
          t?.studentUI?.pages?.notificationMarkAllError ||
          'Impossible de modifier les notifications.'
      );
    }
  };

  const handleUpdateProfile = async (payload) => {
    if (typeof api?.updateProfile === 'function') {
      const res = await api.updateProfile(payload);
      const nextPhone = res?.phone ?? res?.profile?.phone ?? payload.phone;
      setStudentProfile((prev) => ({ ...prev, phone: nextPhone }));
      showToast(
        'success',
        t?.studentUI?.pages?.profileUpdated || 'Profil mis à jour.'
      );
      return res;
    }
    throw new Error(
      t?.studentUI?.pages?.profileUnavailable ||
      'Le service de profil est indisponible.'
    );
  };

  const handleRequestDossier = async () => {
    if (typeof api?.requestDossier === 'function') {
      return api.requestDossier();
    }
    throw new Error(
      'La demande de numéro de dossier n’est pas encore disponible dans le service étudiant.'
    );
  };

  const handleConfirmWithdrawal = async (payload) => {
    if (typeof api?.confirmWithdrawal === 'function') {
      return api.confirmWithdrawal(payload);
    }
    throw new Error(
      'La confirmation de retrait n’est pas encore disponible dans le service étudiant.'
    );
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const pageMeta = useMemo(() => {
    const map = {
      dashboard: {
        title: navLabels.dashboard || 'Tableau de bord étudiant',
        subtitle:
          subtitlesMap.dashboard ||
          'Consultez votre profil, vos documents administratifs et vos informations de stage.',
      },
      documents: {
        title: navLabels.documents || 'Mes documents de stage',
        subtitle:
          subtitlesMap.documents ||
          'Consultez et téléchargez les modèles actifs publiés par l’administration.',
      },
      withdrawal: {
        title: navLabels.withdrawal || 'Retirer les documents',
        subtitle:
          subtitlesMap.withdrawal ||
          'Demandez votre numéro de dossier et confirmez la réception des documents.',
      },
      upload: {
        title: navLabels.upload || 'Déposer les documents signés',
        subtitle:
          subtitlesMap.upload ||
          "Importez vos documents signés et suivez l'historique de vos dépôts.",
      },
      tracking: {
        title: navLabels.tracking || 'Suivi de mon dossier',
        subtitle:
          subtitlesMap.tracking ||
          'Consultez vos documents numérotés et les informations de suivi disponibles.',
      },
      profile: {
        title: navLabels.profile || 'Mon profil',
        subtitle:
          subtitlesMap.profile ||
          'Consultez vos informations académiques et mettez à jour vos coordonnées.',
      },
    };
    return map[activeTab] || map.dashboard;
  }, [activeTab, navLabels, subtitlesMap]);

  const currentStatusLabel = useMemo(() => {
    const st = activeDossier?.status;
    const statusLabels = ui.statusLabels || {};
    if (!st) return statusLabels.available || 'Aucun document numéroté';
    const normalized = String(st).toUpperCase();
    if (normalized === 'DISTRIBUTED') return statusLabels.distributed || 'Document attribué';
    if (normalized === 'RETURNED') return statusLabels.returned || 'Document retourné';
    return String(st);
  }, [activeDossier, ui.statusLabels]);

  return (
    <div
      className={`student-shell ${darkMode ? 'dark' : ''}`}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <StudentSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        t={t}
        studentName={studentProfile.full_name}
        studentMatricule={studentProfile.student_number}
        darkMode={darkMode}
        onLogout={onLogout}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="student-main-area">
        <StudentHeader
          activeTab={activeTab}
          lang={lang}
          t={t}
          notifications={notifications}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onOpenMenu={() => setMobileMenuOpen(true)}
          darkMode={darkMode}
          onToggleDarkMode={onToggleDarkMode}
        />

        {toast && (
          <div
            className={`student-toast toast-${toast.type}`}
            role="status"
            aria-live="polite"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        <main className="student-content">
          {loading ? (
            <div className="student-loading-box" role="status">
              <Loader2 size={28} className="spin-icon" />
              <span>
                {t?.studentUI?.pages?.dashboardLoading ||
                  'Chargement de l’espace étudiant...'}
              </span>
            </div>
          ) : activeTab === 'dashboard' ? (
            <>
              <div className="dashboard-quick-toolbar">
                <div className="quick-actions-row">
                  <button
                    type="button"
                    className="btn-secondary-action"
                    onClick={() => setActiveTab('documents')}
                  >
                    <FileText size={17} />
                    <span>{quickLabels.documents || 'Mes documents'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-secondary-action"
                    onClick={() => setActiveTab('withdrawal')}
                  >
                    <FilePlus2 size={17} />
                    <span>{quickLabels.withdraw || 'Retirer les documents'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-secondary-action"
                    onClick={() => setActiveTab('upload')}
                  >
                    <Upload size={17} />
                    <span>{quickLabels.upload || 'Déposer les documents signés'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-secondary-action"
                    onClick={() => setActiveTab('tracking')}
                  >
                    <GitCommitHorizontal size={17} />
                    <span>{quickLabels.tracking || 'Suivi de mon dossier'}</span>
                  </button>
                </div>

                {api && (
                  <button
                    type="button"
                    className="btn-refresh-data"
                    onClick={() => loadDashboardData(true)}
                    disabled={refreshing}
                  >
                    <RefreshCw size={16} className={refreshing ? 'spin-icon' : ''} />
                    <span>{quickLabels.refresh || 'Actualiser'}</span>
                  </button>
                )}
              </div>

              <div className="student-dashboard-grid">
                <div className="dashboard-identity-card">
                  <div className="identity-card-header">
                    <div className="identity-avatar-lg">
                      {String(studentProfile.full_name || 'E')
                        .trim()
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <div>
                      <span className="identity-role-pill">
                        {ui.studentRole || 'Compte Étudiant'}
                      </span>
                      <h2 className="identity-fullname">{studentProfile.full_name}</h2>
                      {(activeDossier?.document_number || activeDossier?.dossier_number) && (
                        <span className="identity-dossier-code">
                          {ui.documentNumberLabel || 'Numéro de document'} :{' '}
                          <strong>
                            {activeDossier.document_number || activeDossier.dossier_number}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="identity-details-list">
                    <div className="identity-detail-item">
                      <User size={16} />
                      <span>
                        <strong>{ui.fullNameLabel || 'Nom et prénom'} :</strong>{' '}
                        {studentProfile.full_name}
                      </span>
                    </div>
                    <div className="identity-detail-item">
                      <Hash size={16} />
                      <span>
                        <strong>{ui.matriculeLabel || 'Matricule'} :</strong>{' '}
                        {studentProfile.student_number}
                      </span>
                    </div>
                    <div className="identity-detail-item">
                      <Mail size={16} />
                      <span>
                        <strong>{ui.emailLabel || 'Email'} :</strong>{' '}
                        {studentProfile.email || ui.notProvided || 'Non renseignée'}
                      </span>
                    </div>
                    {studentProfile.phone && (
                      <div className="identity-detail-item">
                        <Phone size={16} />
                        <span>
                          <strong>{ui.phoneLabel || 'Téléphone'} :</strong>{' '}
                          {studentProfile.phone}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="dashboard-kpis-grid">
                  <div className="kpi-card">
                    <div className="kpi-icon kpi-blue">
                      <FolderKanban size={22} />
                    </div>
                    <div>
                      <span className="kpi-label">
                        {kpiLabels.dossiersCount || 'Documents numérotés'}
                      </span>
                          <strong className="kpi-value">{dossiers.length}</strong>
                    </div>
                  </div>

                  <div className="kpi-card">
                    <div className="kpi-icon kpi-amber">
                      <Activity size={22} />
                    </div>
                    <div>
                      <span className="kpi-label">
                        {kpiLabels.currentStatus || 'État du document numéroté'}
                      </span>
                      <strong className="kpi-value kpi-status-text">
                        {currentStatusLabel}
                      </strong>
                    </div>
                  </div>

                  <div className="kpi-card">
                    <div className="kpi-icon kpi-indigo">
                      <CalendarCheck size={22} />
                    </div>
                    <div>
                      <span className="kpi-label">
                        {kpiLabels.withdrawalDate || 'Date de retrait des documents'}
                      </span>
                      <strong className="kpi-value kpi-date-text">
                        {formatDateValue(activeDossier?.withdrawn_at, lang) ||
                          ui.notProvided ||
                          'Non renseignée'}
                      </strong>
                    </div>
                  </div>

                  <div className="kpi-card">
                    <div className="kpi-icon kpi-emerald">
                      <CalendarClock size={22} />
                    </div>
                    <div>
                      <span className="kpi-label">
                        {kpiLabels.depositDate || 'Date de retour du document'}
                      </span>
                      <strong className="kpi-value kpi-date-text">
                        {formatDateValue(
                          activeDossier?.returned_at,
                          lang
                        ) ||
                          ui.notProvided ||
                          'Non renseignée'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="dashboard-notifications-card">
                  <div className="section-card-header">
                    <div className="section-title-with-icon">
                      <Bell size={19} />
                      <h3>{notifLabels.title || 'Notifications importantes'}</h3>
                      {unreadCount > 0 && (
                        <span className="section-count-pill">{unreadCount}</span>
                      )}
                    </div>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="mark-read-btn"
                        onClick={handleMarkAllNotificationsRead}
                      >
                        <Check size={15} />
                        <span>{notifLabels.markAllRead || 'Tout marquer comme lu'}</span>
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="empty-state-box">
                      {notifLabels.empty || 'Aucune notification pour le moment.'}
                    </div>
                  ) : (
                    <ul className="dashboard-notifications-list">
                      {notifications.map((notif) => (
                        <li
                          key={notif.id}
                          className={`dashboard-notif-item ${
                            notif.is_read ? 'read' : 'unread'
                          }`}
                        >
                          <div className="dashboard-notif-body">
                            <div className="dashboard-notif-top">
                              <strong>{notif.title || 'Notification'}</strong>
                              {notif.created_at && (
                                <span className="notif-date">
                                  {formatDateValue(notif.created_at, lang)}
                                </span>
                              )}
                            </div>
                            <p>{notif.message || notif.content || ''}</p>
                          </div>

                          {!notif.is_read && (
                            <button
                              type="button"
                              className="btn-mark-single-read"
                              onClick={() => handleMarkNotificationRead(notif.id)}
                            >
                              {notifLabels.markRead || 'Lu'}
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          ) : activeTab === 'documents' ? (
            <StudentDocuments
              documents={documents}
              downloadDocument={handleDownloadDocument}
              darkMode={darkMode}
              onNotify={showToast}
              lang={lang}
              t={t}
            />
          ) : activeTab === 'withdrawal' ? (
            <StudentWithdrawal
              dossier={activeDossier}
              onRequestDossier={handleRequestDossier}
              onConfirmWithdrawal={handleConfirmWithdrawal}
              onNavigateTab={setActiveTab}
              darkMode={darkMode}
              lang={lang}
              t={t}
              onNotify={showToast}
            />
          ) : activeTab === 'upload' ? (
            <StudentUploadDocuments
              dossier={activeDossier}
              availableDocuments={documents}
              submissions={submissions}
              uploadSignedDocument={handleUploadSignedDocument}
              onUploadSuccess={handleUploadSuccess}
              darkMode={darkMode}
              onNotify={showToast}
              lang={lang}
              t={t}
            />
          ) : activeTab === 'tracking' ? (
            <StudentTracking
              documents={dossiers}
              internships={internships}
              fetchTrackingData={api?.getTracking}
              darkMode={darkMode}
              lang={lang}
              t={t}
            />
          ) : activeTab === 'profile' ? (
            <StudentProfile
              profile={studentProfile}
              user={user}
              onUpdateProfile={handleUpdateProfile}
              darkMode={darkMode}
              onNotify={showToast}
              lang={lang}
              t={t}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}