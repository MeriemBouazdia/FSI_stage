import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  CircleDashed,
  Calendar,
} from 'lucide-react';

const DEFAULT_STEPS = [
  {
    stepNumber: 1,
    key: 'REQUEST_SUBMITTED',
    label: 'Demande de documents',
    description: 'La demande de retrait des documents de stage a été enregistrée.',
  },
  {
    stepNumber: 2,
    key: 'DOSSIER_CREATED',
    label: 'Dossier créé',
    description: 'Le numéro de dossier unique a été généré et rattaché au compte.',
  },
  {
    stepNumber: 3,
    key: 'DOCUMENTS_WITHDRAWN',
    label: 'Documents retirés',
    description: 'Le retrait effectif des documents a été confirmé.',
  },
  {
    stepNumber: 4,
    key: 'RECEPTION_SIGNED',
    label: 'Signature de réception effectuée',
    description: 'La signature de confirmation de réception a été enregistrée.',
  },
  {
    stepNumber: 5,
    key: 'SIGNED_DOCS_UPLOADED',
    label: 'Documents signés importés',
    description: 'Les documents remplis et signés ont été déposés pour traitement.',
  },
  {
    stepNumber: 6,
    key: 'UNDER_VERIFICATION',
    label: 'Documents en cours de vérification',
    description: 'L’administration vérifie la conformité des pièces déposées.',
  },
  {
    stepNumber: 7,
    key: 'FINAL_DECISION',
    label: 'Dossier accepté ou refusé',
    description: 'Décision administrative finale sur le dossier de stage.',
  },
];

function formatDateTime(value, lang) {
  if (!value) return null;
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

function normalizeStepStatus(rawStatus, stepNumber, currentStepNumber, dossierStatus) {
  const upper = String(rawStatus || '').toUpperCase();

  if (upper === 'REJECTED' || upper === 'REFUSED') {
    return 'rejected';
  }
  if (upper === 'ACCEPTED' || upper === 'APPROVED' || upper === 'COMPLETED' || upper === 'DONE') {
    return 'completed';
  }
  if (upper === 'IN_PROGRESS' || upper === 'CURRENT' || upper === 'UNDER_VERIFICATION') {
    return 'current';
  }
  if (upper === 'PENDING' || upper === 'UPCOMING') {
    return 'pending';
  }

  if (typeof currentStepNumber === 'number' && currentStepNumber > 0) {
    const normalizedDossierStatus = String(dossierStatus || '').toUpperCase();
    if (
      stepNumber === 7 &&
      (normalizedDossierStatus === 'REJECTED' || normalizedDossierStatus === 'REFUSED')
    ) {
      return 'rejected';
    }
    if (stepNumber < currentStepNumber) return 'completed';
    if (stepNumber === currentStepNumber) {
      if (
        stepNumber === 7 &&
        (normalizedDossierStatus === 'ACCEPTED' || normalizedDossierStatus === 'APPROVED')
      ) {
        return 'completed';
      }
      return 'current';
    }
    return 'pending';
  }

  return 'pending';
}

function getStatusBadgeLabel(statusVisual, stepNumber, dossierStatus) {
  if (statusVisual === 'rejected') return 'Refusé';
  if (statusVisual === 'completed') {
    if (stepNumber === 7) return 'Accepté';
    return 'Terminé';
  }
  if (statusVisual === 'current') {
    const dStatus = String(dossierStatus || '').toUpperCase();
    if (stepNumber === 7 && dStatus === 'REJECTED') return 'Refusé';
    if (stepNumber === 7 && (dStatus === 'ACCEPTED' || dStatus === 'APPROVED')) {
      return 'Accepté';
    }
    return 'En cours';
  }
  return 'En attente';
}

export default function DossierTimeline({
  history = [],
  currentStep = 1,
  dossierStatus = 'PENDING',
  darkMode = false,
  lang = 'fr',
  t = {},
}) {
  const strings = t?.studentUI?.pages?.timeline || {};
  const historyByStep = new Map();
  const historyByKey = new Map();

  if (Array.isArray(history)) {
    history.forEach((item, idx) => {
      const stepNum = Number(item.step_number ?? item.stepNumber ?? idx + 1);
      if (!Number.isNaN(stepNum)) {
        historyByStep.set(stepNum, item);
      }
      if (item.step_key || item.key || item.status) {
        historyByKey.set(String(item.step_key || item.key || item.status).toUpperCase(), item);
      }
    });
  }

  const renderIcon = (visualState) => {
    switch (visualState) {
      case 'completed':
        return <CheckCircle2 size={20} />;
      case 'current':
        return <Clock size={20} />;
      case 'rejected':
        return <XCircle size={20} />;
      default:
        return <CircleDashed size={20} />;
    }
  };

  return (
    <div
      className={`dossier-timeline ${darkMode ? 'dark' : ''}`}
      role="region"
      aria-label={strings.aria || 'Suivi de l’avancement du dossier'}
    >
      <div className="timeline-readonly-notice">
        {strings.notice ||
          'Les étapes, dates et décisions administratives sont mises à jour par le système et l’administration (lecture seule).'}
      </div>

      <ol className="timeline-list">
        {DEFAULT_STEPS.map((baseStep) => {
          const localizedStep = Array.isArray(strings.steps)
            ? strings.steps[baseStep.stepNumber - 1]
            : null;
          const matched =
            historyByStep.get(baseStep.stepNumber) ||
            historyByKey.get(baseStep.key) ||
            {};

          const visualState = normalizeStepStatus(
            matched.visual_status ?? matched.state ?? matched.step_status,
            baseStep.stepNumber,
            Number(currentStep),
            dossierStatus
          );

          const badgeText =
            matched.badge_label ||
            (visualState === 'rejected'
              ? strings.rejected || 'Refusé'
              : visualState === 'completed'
              ? baseStep.stepNumber === 7
                ? strings.accepted || 'Accepté'
                : strings.completed || 'Terminé'
              : visualState === 'current'
              ? strings.current || 'En cours'
              : strings.pending || 'En attente');

          const timestamp = formatDateTime(
            matched.occurred_at ??
              matched.created_at ??
              matched.updated_at ??
              matched.date,
            lang
          );

          const note =
            matched.note ??
            matched.comment ??
            localizedStep?.[1] ??
            baseStep.description;

          return (
            <li
              key={baseStep.key}
              className={`timeline-item status-${visualState}`}
            >
              <div className="timeline-marker" aria-hidden="true">
                {renderIcon(visualState)}
              </div>

              <div className="timeline-content">
                <div className="timeline-item-top">
                  <div className="timeline-title-wrap">
                    <span className="timeline-step-num">
                      {strings.step || 'Étape'} {baseStep.stepNumber}
                    </span>
                    <h4 className="timeline-step-title">
                      {matched.label || matched.title || localizedStep?.[0] || baseStep.label}
                    </h4>
                  </div>

                  <span className={`timeline-badge badge-${visualState}`}>
                    {badgeText}
                  </span>
                </div>

                <p className="timeline-description">{note}</p>

                {timestamp && (
                  <div className="timeline-date">
                    <Calendar size={14} />
                    <span>{timestamp}</span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}