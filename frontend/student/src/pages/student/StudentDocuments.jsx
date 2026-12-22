import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import DocumentCard from '../../components/student/DocumentCard';

function getNormalizedStateKey(doc) {
  const raw = String(doc?.status ?? doc?.state ?? doc?.doc_status ?? 'AVAILABLE').toUpperCase();
  if (raw === 'SIGNED' || raw === 'SIGNÉ' || raw === 'APPROVED' || raw === 'VALIDATED') {
    return 'signed';
  }
  if (raw === 'TO_SUBMIT' || raw === 'À DÉPOSER' || raw === 'A DEPOSER' || raw === 'PENDING_SUBMISSION') {
    return 'to_submit';
  }
  if (raw === 'DOWNLOADED' || raw === 'TÉLÉCHARGÉ' || raw === 'TELECHARGE') {
    return 'downloaded';
  }
  return 'available';
}

function resolveFileName(docItem, fallbackName) {
  if (fallbackName) return fallbackName;
  if (docItem?.file_name) return docItem.file_name;
  if (docItem?.file_url) {
    try {
      const cleanUrl = String(docItem.file_url).split('?')[0];
      const lastPart = cleanUrl.split('/').pop();
      if (lastPart && lastPart.includes('.')) return decodeURIComponent(lastPart);
    } catch {
      // Ignore URL parse error
    }
  }
  const base = (docItem?.title || docItem?.name || `document-${docItem?.id || 'file'}`)
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_');
  const ext = docItem?.extension
    ? String(docItem.extension).replace(/^\./, '')
    : 'docx';
  return `${base}.${ext}`;
}

export default function StudentDocuments({
  documents: externalDocuments,
  fetchDocuments,
  downloadDocument,
  darkMode = false,
  onNotify,
  lang = 'fr',
  t = {},
}) {
  const strings = t?.studentUI?.pages?.documents || {};
  const cardStrings = t?.studentUI?.pages?.documentCard || {};
  const [documents, setDocuments] = useState(
    Array.isArray(externalDocuments) ? externalDocuments : []
  );
  const [loading, setLoading] = useState(!Array.isArray(externalDocuments));
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [banner, setBanner] = useState(null);
  const filterOptions = [
    { key: 'all', label: strings.filterAll || 'Tous' },
    { key: 'available', label: strings.filterAvailable || 'Disponible' },
    { key: 'downloaded', label: strings.filterDownloaded || 'Téléchargé' },
    { key: 'to_submit', label: strings.filterToSubmit || 'À déposer' },
    { key: 'signed', label: strings.filterSigned || 'Signé' },
  ];

  const pushMessage = useCallback(
    (type, text) => {
      setBanner({ type, text });
      if (typeof onNotify === 'function') {
        onNotify(type, text);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [banner]);

  const loadDocuments = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setRefreshing(true);
      } else if (!Array.isArray(externalDocuments)) {
        setLoading(true);
      }

      try {
        if (typeof fetchDocuments === 'function') {
          const response = await fetchDocuments();
          const list = Array.isArray(response)
            ? response
            : Array.isArray(response?.documents)
            ? response.documents
            : [];
          setDocuments(list);
        } else if (Array.isArray(externalDocuments)) {
          setDocuments(externalDocuments);
        }
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          strings.loadError ||
          'Impossible de charger la liste des documents disponibles.';
        pushMessage('error', msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [externalDocuments, fetchDocuments, pushMessage]
  );

  useEffect(() => {
    if (Array.isArray(externalDocuments)) {
      setDocuments(externalDocuments);
      setLoading(false);
    }
  }, [externalDocuments]);

  useEffect(() => {
    loadDocuments(false);
  }, [loadDocuments]);

  const handleDownloadDocument = async (docItem) => {
    const docId = docItem?.id ?? docItem?.document_id ?? docItem?.code;
    if (!docId) return;

    try {
      let blobOrUrl = null;
      let alreadyTriggeredDownload = false;
      let fileName = resolveFileName(docItem, null);

      if (typeof downloadDocument === 'function') {
        const result = await downloadDocument(docItem);
        if (result instanceof Blob) {
          blobOrUrl = URL.createObjectURL(result);
        } else if (result?.blob instanceof Blob) {
          if (result.fileName) {
            fileName = result.fileName;
            alreadyTriggeredDownload = true;
          } else {
            blobOrUrl = URL.createObjectURL(result.blob);
          }
        } else if (typeof result === 'string') {
          blobOrUrl = result;
        } else if (result?.file_url || result?.url) {
          blobOrUrl = result.file_url || result.url;
          fileName = resolveFileName(docItem, result.fileName);
        } else if (result?.downloaded) {
          alreadyTriggeredDownload = true;
        }
      }

      if (!alreadyTriggeredDownload && !blobOrUrl && docItem?.file_url) {
        blobOrUrl = docItem.file_url;
      }

      if (!alreadyTriggeredDownload && !blobOrUrl) {
        throw new Error(
          (strings.noFile || 'Aucun fichier modèle n’est associé à « {name} ».').replace(
            '{name}',
            docItem.title || docItem.name || docId
          )
        );
      }

      if (!alreadyTriggeredDownload && blobOrUrl) {
        const link = document.createElement('a');
        link.href = blobOrUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();

        if (blobOrUrl.startsWith('blob:')) {
          setTimeout(() => URL.revokeObjectURL(blobOrUrl), 2000);
        }
      }

      setDocuments((prev) =>
        prev.map((item) => {
          const id = item.id ?? item.document_id ?? item.code;
          if (id !== docId) return item;
          const currentState = getNormalizedStateKey(item);
          if (currentState === 'available') {
            return { ...item, status: 'DOWNLOADED', state: 'DOWNLOADED' };
          }
          return item;
        })
      );

      pushMessage(
        'success',
        (strings.downloadSuccess || 'Le document « {name} » a été téléchargé.').replace(
          '{name}',
          docItem.title || docItem.name || fileName
        )
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        strings.downloadError ||
        'Erreur lors du téléchargement du document.';
      pushMessage('error', msg);
    }
  };

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchesStatus =
        statusFilter === 'all' || getNormalizedStateKey(doc) === statusFilter;

      const query = searchQuery.trim().toLowerCase();
      if (!query) return matchesStatus;

      const title = String(doc.title ?? doc.name ?? doc.document_name ?? '').toLowerCase();
      const desc = String(doc.description ?? '').toLowerCase();
      return matchesStatus && (title.includes(query) || desc.includes(query));
    });
  }, [documents, searchQuery, statusFilter]);

  return (
    <section
      className={`student-documents-page ${darkMode ? 'dark' : ''}`}
      aria-label={strings.aria || 'Mes documents de stage'}
    >
      <div className="documents-toolbar">
        <div className="documents-search-box">
          <Search size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={strings.searchPlaceholder || 'Rechercher un document...'}
            aria-label={strings.searchAria || 'Rechercher un document'}
          />
        </div>

        <div className="documents-filters" role="group" aria-label={strings.filtersAria || 'Filtrer par état'}>
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              className={`filter-chip ${statusFilter === opt.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn-secondary-action"
          onClick={() => loadDocuments(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw size={16} className={refreshing ? 'spin-icon' : ''} />
          <span>{refreshing ? strings.refreshing || 'Actualisation...' : strings.refresh || 'Actualiser'}</span>
        </button>
      </div>

      {banner && (
        <div className={`page-inline-alert alert-${banner.type}`} role="alert">
          {banner.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {loading ? (
        <div className="student-loading-box" role="status">
          <Loader2 size={26} className="spin-icon" />
          <span>{strings.loading || 'Chargement des documents administratifs...'}</span>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="documents-empty-state">
          <FileText size={32} />
          <h3>{strings.emptyTitle || 'Aucun document disponible'}</h3>
          <p>{strings.emptyText || 'Aucun document administratif de stage ne correspond aux critères sélectionnés ou n’a encore été publié par l’administration.'}</p>
        </div>
      ) : (
        <div className="documents-grid">
          {filteredDocuments.map((doc, index) => {
            const key = doc.id ?? doc.document_id ?? index;
            return (
              <DocumentCard
                key={key}
                documentItem={doc}
                onDownload={handleDownloadDocument}
                darkMode={darkMode}
                lang={lang}
                t={t}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}