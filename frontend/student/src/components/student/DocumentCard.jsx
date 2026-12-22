import React, { useState } from 'react';
import {
  FileText,
  Download,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  FolderUp,
  Loader2,
} from 'lucide-react';

function formatPublishDate(value, unspecifiedText, locale) {
  if (!value) return unspecifiedText || 'Date non précisée';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(locale || 'fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function normalizeDocumentState(rawState) {
  const value = String(rawState || 'AVAILABLE').toUpperCase();

  if (
    value === 'SIGNED' ||
    value === 'SIGNÉ' ||
    value === 'APPROVED' ||
    value === 'VALIDATED'
  ) {
    return {
      code: 'signed',
      label: 'Signé',
      icon: FileCheck2,
    };
  }

  if (
    value === 'TO_SUBMIT' ||
    value === 'À DÉPOSER' ||
    value === 'A DEPOSER' ||
    value === 'PENDING_SUBMISSION'
  ) {
    return {
      code: 'to_submit',
      label: 'À déposer',
      icon: FolderUp,
    };
  }

  if (
    value === 'DOWNLOADED' ||
    value === 'TÉLÉCHARGÉ' ||
    value === 'TELECHARGE'
  ) {
    return {
      code: 'downloaded',
      label: 'Téléchargé',
      icon: CheckCircle2,
    };
  }

  return {
    code: 'available',
    label: 'Disponible',
    icon: Clock,
  };
}

export default function DocumentCard({
  documentItem,
  onDownload,
  darkMode = false,
  disabled = false,
  lang = 'fr',
  t = {},
}) {
  const strings = t?.studentUI?.pages?.documentCard || {};
  const [isDownloading, setIsDownloading] = useState(false);

  if (!documentItem) return null;

  const docId = documentItem.id ?? documentItem.document_id;
  const title =
    documentItem.title ??
    documentItem.name ??
    documentItem.document_name ??
    'Document administratif';
  const description = documentItem.description ?? '';
  const publishedAt =
    documentItem.published_at ??
    documentItem.publishedAt ??
    documentItem.created_at;

  const stateInfo = normalizeDocumentState(
    documentItem.status ?? documentItem.state ?? documentItem.doc_status
  );
  const localizedStateLabels = {
    signed: strings.signed,
    to_submit: strings.toSubmit,
    downloaded: strings.downloaded,
    available: strings.available,
  };
  stateInfo.label = localizedStateLabels[stateInfo.code] || stateInfo.label;
  const StatusIcon = stateInfo.icon;

  const handleDownloadClick = async () => {
    if (disabled || isDownloading || typeof onDownload !== 'function') return;
    setIsDownloading(true);
    try {
      await onDownload(documentItem);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <article className={`document-card ${darkMode ? 'dark' : ''}`}>
      <div className="document-card-top">
        <div className="document-icon-badge" aria-hidden="true">
          <FileText size={22} />
        </div>

        <span className={`doc-status-badge doc-status-${stateInfo.code}`}>
          <StatusIcon size={14} />
          <span>{stateInfo.label}</span>
        </span>
      </div>

      <div className="document-card-body">
        <h3 className="document-title" title={title}>
          {title}
        </h3>

        {typeof documentItem.isRequired === 'boolean' && (
          <p className="document-description">
            {documentItem.isRequired
              ? strings.required || 'Obligatoire'
              : strings.optional || 'Facultatif'}
          </p>
        )}

        {description && <p className="document-description">{description}</p>}

        <div className="document-meta">
          <Calendar size={14} />
          <span>
            {(strings.published || 'Publié le : {date}')
              .replace(
                '{date}',
                formatPublishDate(
                  publishedAt,
                  strings.unspecifiedDate,
                  lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-GB' : 'fr-FR'
                )
              )}
          </span>
        </div>
      </div>

      <div className="document-card-footer">
        <button
          type="button"
          className="btn-download-pdf"
          onClick={handleDownloadClick}
          disabled={disabled || isDownloading || !docId}
        >
          {isDownloading ? (
            <>
              <Loader2 size={16} className="spin-icon" />
              <span>{strings.downloading || 'Téléchargement...'}</span>
            </>
          ) : (
            <>
              <Download size={16} />
              <span>{strings.download || 'Télécharger PDF'}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}