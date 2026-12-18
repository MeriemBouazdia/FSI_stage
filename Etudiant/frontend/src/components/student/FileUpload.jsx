import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  UploadCloud,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';

export default function FileUpload({
  documents = [],
  onSubmit,
  maxSizeMB = 5,
  disabled = false,
  darkMode = false,
  lang = 'fr',
  t = {},
}) {
  const strings = t?.studentUI?.pages?.fileUpload || {};
  const fileInputRef = useRef(null);

  const [selectedDocId, setSelectedDocId] = useState(
    documents.length > 0 ? String(documents[0].id ?? documents[0].document_id ?? '') : ''
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (documents.length === 0) {
      setSelectedDocId('');
      return;
    }
    const validIds = documents.map((doc, index) =>
      String(doc.id ?? doc.document_id ?? index)
    );
    if (!validIds.includes(String(selectedDocId))) {
      setSelectedDocId(validIds[0]);
    }
  }, [documents, selectedDocId]);

  const maxBytes = maxSizeMB * 1024 * 1024;

  const formatFileSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} ${strings.bytes || 'o'}`;
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} ${lang === 'en' ? 'KB' : lang === 'ar' ? 'كيلوبايت' : 'Ko'}`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} ${lang === 'ar' ? 'ميغابايت' : 'Mo'}`;
  };

  const validateAndSetFile = (file) => {
    if (!file) return;

    const isPdfMime = file.type === 'application/pdf';
    const isPdfExtension = file.name.toLowerCase().endsWith('.pdf');

    if (!isPdfMime && !isPdfExtension) {
      setSelectedFile(null);
      setErrorMessage(strings.invalidType || 'Seuls les fichiers au format PDF (.pdf) sont acceptés.');
      return;
    }

    if (file.size <= 0) {
      setSelectedFile(null);
      setErrorMessage(strings.emptyFile || 'Le fichier sélectionné est vide.');
      return;
    }

    if (file.size > maxBytes) {
      setSelectedFile(null);
      setErrorMessage(
        (strings.tooLarge || 'La taille du fichier dépasse la limite autorisée de {size} Mo.')
          .replace('{size}', maxSizeMB)
      );
      return;
    }

    setErrorMessage('');
    setSelectedFile(file);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    validateAndSetFile(file);
  };

  const handleTriggerFilePicker = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setErrorMessage('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFormSubmit = (event) => {
    event.preventDefault();
    if (disabled) return;

    if (!selectedDocId) {
      setErrorMessage(strings.selectDocument || 'Veuillez sélectionner le document concerné.');
      return;
    }

    if (!selectedFile) {
      setErrorMessage(strings.selectFile || 'Veuillez importer un fichier PDF signé avant de confirmer.');
      return;
    }

    setErrorMessage('');
    if (typeof onSubmit === 'function') {
      onSubmit({
        documentId: selectedDocId,
        file: selectedFile,
      });
    }
  };

  return (
    <form
      className={`file-upload-card ${darkMode ? 'dark' : ''}`}
      onSubmit={handleFormSubmit}
      noValidate
    >
      <div className="form-group">
        <label htmlFor="signed-doc-select" className="form-label">
          {strings.documentLabel || 'Document concerné'}
        </label>
        <select
          id="signed-doc-select"
          className="form-select"
          value={selectedDocId}
          disabled={disabled || documents.length === 0}
          onChange={(e) => {
            setSelectedDocId(e.target.value);
            setErrorMessage('');
          }}
        >
          {documents.length === 0 ? (
            <option value="">
              {strings.noDocumentOption || 'Aucun document disponible pour le dépôt'}
            </option>
          ) : (
            documents.map((doc, index) => {
              const id = doc.id ?? doc.document_id ?? index;
              const title = doc.title ?? doc.name ?? doc.document_name ?? `Document ${index + 1}`;
              return (
                <option key={id} value={String(id)}>
                  {title}
                </option>
              );
            })
          )}
        </select>
      </div>

      <div className="form-group">
        <span className="form-label">{strings.fileLabel || 'Fichier PDF signé'}</span>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleFileChange}
          disabled={disabled}
          style={{ display: 'none' }}
        />

        {!selectedFile ? (
          <div
            className={`dropzone-box ${disabled ? 'disabled' : ''}`}
            onClick={handleTriggerFilePicker}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleTriggerFilePicker();
              }
            }}
          >
            <UploadCloud size={28} />
            <p className="dropzone-title">
              {strings.dropTitle || 'Cliquez pour importer votre document PDF signé'}
            </p>
            <span className="dropzone-hint">
              {(strings.dropHint || 'Format accepté : PDF uniquement • Taille maximale : {size} Mo')
                .replace('{size}', maxSizeMB)}
            </span>
          </div>
        ) : (
          <div className="selected-file-box">
            <div className="selected-file-info">
              <FileText size={22} />
              <div>
                <div className="selected-file-name">{selectedFile.name}</div>
                <div className="selected-file-meta">
                  {(strings.readyMeta || '{size} • PDF prêt pour le dépôt')
                    .replace('{size}', formatFileSize(selectedFile.size))}
                </div>
              </div>
            </div>

            <div className="selected-file-actions">
              <button
                type="button"
                className="btn-secondary-sm"
                onClick={handleTriggerFilePicker}
                disabled={disabled}
                title={strings.replaceTitle || 'Remplacer le fichier'}
              >
                <RefreshCw size={15} />
                <span>{strings.replace || 'Remplacer'}</span>
              </button>
              <button
                type="button"
                className="btn-icon-danger"
                onClick={handleRemoveFile}
                disabled={disabled}
                title={strings.removeTitle || 'Retirer le fichier'}
                aria-label={strings.removeTitle || 'Retirer le fichier'}
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="upload-error-box" role="alert">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="upload-submit-bar">
        <button
          type="submit"
          className="btn-primary-action"
          disabled={disabled || !selectedFile || !selectedDocId}
        >
          <CheckCircle2 size={18} />
          <span>{strings.confirm || 'Confirmer le dépôt'}</span>
        </button>
      </div>
    </form>
  );
}