import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  FileCheck2,
  Clock,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import FileUpload from '../../components/student/FileUpload';

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatSubmissionStatus(rawStatus, statusStrings) {
  if (!rawStatus) return statusStrings?.pendingValidation || 'En attente de validation';
  const upper = String(rawStatus).toUpperCase();
  const statusMap = {
    PENDING_VALIDATION: statusStrings?.pendingValidation,
    SUBMITTED: statusStrings?.pendingValidation,
    PENDING: statusStrings?.pendingValidation,
    EN_ATTENTE: statusStrings?.pendingValidation,
    UNDER_VERIFICATION: statusStrings?.underVerification,
    APPROVED: statusStrings?.approved,
    ACCEPTED: statusStrings?.accepted,
    ACCEPTEE: statusStrings?.accepted,
    REJECTED: statusStrings?.rejected,
    REFUSEE: statusStrings?.rejected,
  };
  return statusMap[upper] || String(rawStatus);
}

export default function StudentUploadDocuments({
  dossier = null,
  availableDocuments: externalDocs,
  submissions: externalSubmissions,
  fetchUploadData,
  uploadSignedDocument,
  maxSizeMB = 5,
  darkMode = false,
  onNotify,
  onUploadSuccess,
  lang = 'fr',
  t = {},
}) {
  const strings = t?.studentUI?.pages?.upload || {};
  const fileStrings = t?.studentUI?.pages?.fileUpload || {};
  const [documents, setDocuments] = useState(
    Array.isArray(externalDocs) ? externalDocs : []
  );
  const [submissions, setSubmissions] = useState(
    Array.isArray(externalSubmissions) ? externalSubmissions : []
  );
  const [loading, setLoading] = useState(
    !Array.isArray(externalDocs) && typeof fetchUploadData === 'function'
  );
  const [isUploading, setIsUploading] = useState(false);
  const [alertBox, setAlertBox] = useState(null);

  const notify = useCallback(
    (type, text) => {
      setAlertBox({ type, text });
      if (typeof onNotify === 'function') {
        onNotify(type, text);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (!alertBox) return;
    const timer = setTimeout(() => setAlertBox(null), 6000);
    return () => clearTimeout(timer);
  }, [alertBox]);

  useEffect(() => {
    if (Array.isArray(externalDocs)) setDocuments(externalDocs);
  }, [externalDocs]);

  useEffect(() => {
    if (Array.isArray(externalSubmissions)) setSubmissions(externalSubmissions);
  }, [externalSubmissions]);

  const loadUploadData = useCallback(async () => {
    if (typeof fetchUploadData !== 'function') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchUploadData();
      if (Array.isArray(data?.documents)) setDocuments(data.documents);
      if (Array.isArray(data?.submissions)) setSubmissions(data.submissions);
    } catch (err) {
      notify(
        'error',
        err?.response?.data?.message ||
          err?.message ||
          strings.loadError ||
          'Impossible de charger les données de dépôt des documents.'
      );
    } finally {
      setLoading(false);
    }
  }, [fetchUploadData, notify]);

  useEffect(() => {
    if (!Array.isArray(externalDocs) && typeof fetchUploadData === 'function') {
      loadUploadData();
    }
  }, [externalDocs, fetchUploadData, loadUploadData]);

  const handleConfirmUpload = async ({ documentId, file }) => {
    if (isUploading || !file) return;

    const matchedDoc = documents.find(
      (d) => String(d.id ?? d.document_id ?? d.code) === String(documentId)
    );
    const docName =
      matchedDoc?.title ||
      matchedDoc?.name ||
      matchedDoc?.document_name ||
      `Document #${documentId}`;

    setIsUploading(true);
    try {
      let createdSubmission = null;
      if (typeof uploadSignedDocument === 'function') {
        const res = await uploadSignedDocument({
          documentId,
          file,
          dossierId: dossier?.dossier_id ?? dossier?.id ?? null,
        });
        createdSubmission = res?.submission || res?.data || res || null;
      }

      const newRecord =
        createdSubmission &&
        typeof createdSubmission === 'object' &&
        createdSubmission.document_name
          ? createdSubmission
          : {
              id: createdSubmission?.id || `local-${Date.now()}`,
              dossier_number: dossier?.dossier_number || 'En cours d’attribution',
              document_name: docName,
              file_name: file.name,
              uploaded_at: new Date().toISOString(),
              status: 'PENDING_VALIDATION',
            };

      setSubmissions((prev) => [newRecord, ...prev]);

      if (typeof onUploadSuccess === 'function') {
        onUploadSuccess(newRecord);
      }

      notify(
        'success',
        (strings.uploadSuccess ||
          'Le fichier « {name} » a été déposé avec le statut « En attente de validation ».').replace(
          '{name}',
          file.name
        )
      );
    } catch (err) {
      notify(
        'error',
        err?.response?.data?.message ||
          err?.message ||
          strings.uploadError ||
          'Erreur lors du dépôt du document PDF signé.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section
      className={`student-upload-page ${darkMode ? 'dark' : ''}`}
      aria-label={strings.aria || 'Déposer les documents signés'}
    >
      <div className="upload-page-header">
        <div>
          <h3>{strings.title || 'Dépôt des documents signés (PDF)'}</h3>
          <p>
            {strings.intro || 'Après impression, remplissage et signature, importez votre document au format PDF.'}{' '}
            <strong>« {strings.pendingStatus || 'En attente de validation'} »</strong>.
          </p>
        </div>

        {typeof fetchUploadData === 'function' && (
          <button
            type="button"
            className="btn-secondary-sm"
            onClick={loadUploadData}
            disabled={loading || isUploading}
          >
            <RefreshCw size={15} />
            <span>{strings.refresh || 'Actualiser'}</span>
          </button>
        )}
      </div>

      {alertBox && (
        <div className={`page-inline-alert alert-${alertBox.type}`} role="alert">
          {alertBox.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{alertBox.text}</span>
        </div>
      )}

      {loading ? (
        <div className="student-loading-box" role="status">
          <Loader2 size={26} className="spin-icon" />
          <span>{strings.loading || 'Chargement du formulaire de dépôt...'}</span>
        </div>
      ) : (
        <>
          <FileUpload
            documents={documents}
            onSubmit={handleConfirmUpload}
            maxSizeMB={maxSizeMB}
            disabled={isUploading}
            darkMode={darkMode}
            lang={lang}
            t={t}
          />

          <div className="submissions-history-card">
            <div className="section-card-header">
              <div className="section-title-with-icon">
                <FileCheck2 size={19} />
                <h3>{strings.historyTitle || 'Documents déposés'}</h3>
              </div>
              <span className="section-count-pill">{submissions.length}</span>
            </div>

            {submissions.length === 0 ? (
              <div className="empty-state-box">
                {strings.empty || 'Aucun document signé n’a encore été déposé.'}
              </div>
            ) : (
              <div className="table-responsive-wrap">
                <table className="student-data-table">
                  <thead>
                    <tr>
                      {(strings.headers || [
                        'N° Dossier','Document','Fichier','Date et heure de dépôt','Statut','Vérification du matricule','Observation administrative'
                      ]).map((header) => <th key={header}>{header}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((item, index) => {
                      const rowId = item.id ?? item.submission_id ?? index;
                      const dossierNum =
                        item.dossier_number || dossier?.dossier_number || strings.dash || '—';
                      const docLabel =
                        item.document_name || item.document_title || item.title || strings.dash || '—';
                      const fileLabel =
                        item.file_name || item.original_name || item.file_path || strings.dash || '—';
                      const depositedAt =
                        item.uploaded_at || item.deposited_at || item.created_at;
                      const statusLabel = formatSubmissionStatus(item.status, strings.status);
                      const verificationLabels = {
                        found: strings.verification?.found || 'Matricule trouvé',
                        not_found: strings.verification?.notFound || 'Absent de la liste officielle',
                        mismatch: strings.verification?.mismatch || 'Incohérence à vérifier',
                        not_checked: strings.verification?.notChecked || 'Non vérifié',
                      };

                      return (
                        <tr key={rowId}>
                          <td>
                            <strong>{dossierNum}</strong>
                          </td>
                          <td>{docLabel}</td>
                          <td className="file-name-cell">{fileLabel}</td>
                          <td>{formatDateTime(depositedAt)}</td>
                          <td>
                            <span className="submission-status-badge">
                              <Clock size={13} />
                              <span>{statusLabel}</span>
                            </span>
                          </td>
                          <td>
                            {verificationLabels[item.verification_status] ||
                              item.verification_details ||
                              (strings.verification?.notChecked || 'Non vérifié')}
                            {item.verification_details &&
                              verificationLabels[item.verification_status] && (
                                <div>{item.verification_details}</div>
                              )}
                          </td>
                          <td>{item.comment || item.verification_details || strings.dash || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}