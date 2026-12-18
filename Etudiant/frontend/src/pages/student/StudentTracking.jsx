import React, { useCallback, useState } from 'react';
import { AlertCircle, Calendar, Loader2, RefreshCw, Route } from 'lucide-react';
import DossierTimeline from '../../components/student/DossierTimeline';

function formatDate(value, strings, lang) {
  if (!value) return strings?.notProvided || 'Non renseignée';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-GB' : 'fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusLabel(status, strings) {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'RETURNED') return strings?.returned || 'Retourné';
  if (normalized === 'DISTRIBUTED') return strings?.distributed || 'Attribué';
  if (normalized === 'AVAILABLE') return strings?.available || 'Disponible';
  return status || strings?.notProvided || 'Non renseigné';
}

export default function StudentTracking({
  documents = [],
  internships = [],
  fetchTrackingData,
  darkMode = false,
  lang = 'fr',
  t = {},
}) {
  const strings = t?.studentUI?.pages?.tracking || {};
  const [numberedDocuments, setNumberedDocuments] = useState(documents);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const refresh = useCallback(async () => {
    if (typeof fetchTrackingData !== 'function') return;
    setRefreshing(true);
    setErrorMessage('');
    try {
      const rows = await fetchTrackingData();
      setNumberedDocuments(Array.isArray(rows) ? rows : []);
    } catch (error) {
      setErrorMessage(error.message || strings.loadError || 'Impossible de charger le suivi.');
    } finally {
      setRefreshing(false);
    }
  }, [fetchTrackingData, strings.loadError]);

  React.useEffect(() => {
    setNumberedDocuments(documents);
  }, [documents]);

  return (
    <section
      className={`student-tracking-page ${darkMode ? 'dark' : ''}`}
      aria-label={strings.aria || 'Suivi de mes documents et de mon stage'}
    >
      <div className="tracking-top-bar">
        <div>
          <h3>{strings.title || 'Mes documents numérotés et mon stage'}</h3>
          <p>{strings.intro || 'Les informations ci-dessous proviennent des enregistrements officiels de l’administration.'}</p>
        </div>
        {typeof fetchTrackingData === 'function' && (
          <button
            type="button"
            className="btn-secondary-action"
            onClick={refresh}
            disabled={refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'spin-icon' : ''} />
            <span>{refreshing ? strings.refreshing || 'Actualisation...' : strings.refresh || 'Actualiser'}</span>
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="page-inline-alert alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      <DossierTimeline
        history={numberedDocuments}
        currentStep={
          Number(
            numberedDocuments[0]?.current_step ??
              numberedDocuments[0]?.currentStep ??
              1
          ) || 1
        }
        dossierStatus={numberedDocuments[0]?.status || 'PENDING'}
        darkMode={darkMode}
        lang={lang}
        t={t}
      />

      <div className="withdrawal-card">
        <div className="section-card-header">
          <div className="section-title-with-icon">
            <Route size={19} />
            <h3>{strings.numberedTitle || 'Numéros attribués'}</h3>
          </div>
        </div>
        {refreshing ? (
          <div className="student-loading-box" role="status">
            <Loader2 size={24} className="spin-icon" />
            <span>{strings.loading || 'Chargement...'}</span>
          </div>
        ) : numberedDocuments.length === 0 ? (
          <div className="empty-state-box">
            {strings.emptyNumbered || 'Aucun numéro de document ne vous a encore été attribué.'}
          </div>
        ) : (
          <div className="table-responsive-wrap">
            <table className="student-data-table">
              <thead>
                <tr>
                  {(strings.headers || ['Numéro','Type','Année académique','Statut','Signature','Retrait','Retour']).map((header) => (
                    <th key={header}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {numberedDocuments.map((item) => (
                  <tr key={item.id}>
                    <td>{item.document_number || '—'}</td>
                    <td>{item.document_type || '—'}</td>
                    <td>{item.academic_year || '—'}</td>
                    <td>{statusLabel(item.status, strings)}</td>
                    <td>{item.signature_status === 'signed' ? strings.signed || 'Signé' : '—'}</td>
                    <td>{formatDate(item.withdrawn_at, strings, lang)}</td>
                    <td>{formatDate(item.returned_at, strings, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="withdrawal-card">
        <div className="section-card-header">
          <div className="section-title-with-icon">
            <Calendar size={19} />
            <h3>{strings.internshipTitle || 'Suivi de stage'}</h3>
          </div>
        </div>
        {internships.length === 0 ? (
          <div className="empty-state-box">
            {strings.emptyInternships || 'Aucune affectation de stage n’est disponible pour votre compte.'}
          </div>
        ) : (
          <div className="table-responsive-wrap">
            <table className="student-data-table">
              <thead>
                <tr>
                  {(strings.internshipHeaders || ['Encadrant','Progression']).map((header) => (
                    <th key={header}>{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {internships.map((item) => (
                  <tr key={item.id}>
                    <td>{item.encadrant?.nom || strings.notProvided || 'Non renseigné'}</td>
                    <td>
                      {Number.isFinite(Number(item.progression))
                        ? `${item.progression}%`
                        : strings.noProgress || 'Non renseignée'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
