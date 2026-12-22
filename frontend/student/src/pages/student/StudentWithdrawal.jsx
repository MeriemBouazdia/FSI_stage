import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FilePlus2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Calendar,
  Hash,
} from 'lucide-react';
import SignaturePad from '../../components/student/SignaturePad';

const COPY = {
  fr: {
    ariaLabel: 'Retirer les documents',
    step1Title: '1. Demande de numéro de dossier de stage',
    step1Desc:
      'Générez ou récupérez votre numéro officiel de dossier de stage avant de procéder au retrait et à la signature.',
    requestBtn: 'Demander mon numéro de dossier',
    requesting: 'Attribution en cours...',
    dossierReady: 'Numéro de dossier attribué :',
    dossierStatusLabel: 'État actuel :',
    step2Title: '2. Signature électronique de réception et retrait',
    step2Desc:
      'Signez dans le cadre ci-dessous pour confirmer la réception et le retrait de vos documents de stage.',
    signPlaceholder: 'Signez ici avec la souris ou le doigt',
    clearSig: 'Effacer',
    confirmBtn: 'Confirmer la réception et retirer',
    confirming: 'Enregistrement...',
    withdrawnBanner:
      'La réception a bien été signée et le retrait des documents est enregistré.',
    withdrawalDateLabel: 'Date de retrait :',
    goToDocuments: 'Accéder à mes documents',
    goToUpload: 'Déposer les documents signés',
    needDossierFirst: 'Veuillez d’abord demander votre numéro de dossier.',
    needSignature: 'Veuillez apposer votre signature avant de confirmer le retrait.',
    requestError: 'Erreur lors de la demande du numéro de dossier.',
    withdrawError: 'Erreur lors de l’enregistrement du retrait.',
    statuses: {
      CREATED: 'Dossier créé',
      WITHDRAWN: 'Documents retirés',
      SIGNED_RECEPTION: 'Réception signée',
      DOCUMENTS_UPLOADED: 'Documents déposés',
      ACCEPTED: 'Accepté',
      REJECTED: 'Refusé',
    },
  },
  ar: {
    ariaLabel: 'سحب الوثائق',
    step1Title: '1. طلب رقم ملف التربص',
    step1Desc:
      'قم باستخراج أو تأكيد رقم ملف التربص الرسمي الخاص بك قبل الانتقال إلى سحب الوثائق والتوقيع.',
    requestBtn: 'طلب رقم ملفي',
    requesting: 'جاري المنح...',
    dossierReady: 'رقم الملف الممنوح:',
    dossierStatusLabel: 'الحالة الحالية:',
    step2Title: '2. التوقيع الإلكتروني على الاستلام والسحب',
    step2Desc:
      'وقّع داخل الإطار أدناه لتأكيد استلام وسحب وثائق التربص الخاصة بك.',
    signPlaceholder: 'وقّع هنا باستخدام الفأرة أو اللمس',
    clearSig: 'مسح',
    confirmBtn: 'تأكيد الاستلام وسحب الوثائق',
    confirming: 'جاري التسجيل...',
    withdrawnBanner: 'تم تسجيل التوقيع وتأكيد سحب الوثائق بنجاح.',
    withdrawalDateLabel: 'تاريخ السحب:',
    goToDocuments: 'الانتقال إلى وثائقي',
    goToUpload: 'إيداع الوثائق الموقّعة',
    needDossierFirst: 'يرجى أولاً طلب رقم ملف التربص.',
    needSignature: 'يرجى وضع توقيعك قبل تأكيد السحب.',
    requestError: 'حدث خطأ أثناء طلب رقم الملف.',
    withdrawError: 'حدث خطأ أثناء تسجيل عملية السحب.',
    statuses: {
      CREATED: 'تم إنشاء الملف',
      WITHDRAWN: 'تم سحب الوثائق',
      SIGNED_RECEPTION: 'تم توقيع الاستلام',
      DOCUMENTS_UPLOADED: 'تم إيداع الوثائق',
      ACCEPTED: 'مقبول',
      REJECTED: 'مرفوض',
    },
  },
  en: {
    ariaLabel: 'Withdraw documents',
    step1Title: '1. Request internship dossier number',
    step1Desc:
      'Generate or retrieve your official internship dossier number before withdrawing and signing for documents.',
    requestBtn: 'Request my dossier number',
    requesting: 'Assigning...',
    dossierReady: 'Assigned dossier number:',
    dossierStatusLabel: 'Current status:',
    step2Title: '2. Electronic signature of receipt & withdrawal',
    step2Desc:
      'Sign in the box below to confirm receipt and withdrawal of your internship documents.',
    signPlaceholder: 'Sign here with mouse or touch',
    clearSig: 'Clear',
    confirmBtn: 'Confirm receipt & withdraw',
    confirming: 'Saving...',
    withdrawnBanner:
      'Receipt has been signed and document withdrawal is recorded.',
    withdrawalDateLabel: 'Withdrawal date:',
    goToDocuments: 'Go to my documents',
    goToUpload: 'Upload signed documents',
    needDossierFirst: 'Please request your dossier number first.',
    needSignature: 'Please provide your signature before confirming withdrawal.',
    requestError: 'Error requesting dossier number.',
    withdrawError: 'Error recording withdrawal.',
    statuses: {
      CREATED: 'Dossier created',
      WITHDRAWN: 'Documents withdrawn',
      SIGNED_RECEPTION: 'Receipt signed',
      DOCUMENTS_UPLOADED: 'Documents uploaded',
      ACCEPTED: 'Accepted',
      REJECTED: 'Rejected',
    },
  },
};

function formatDate(value, uiLang = 'fr') {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const locale =
    uiLang === 'ar' ? 'ar-DZ' : uiLang === 'en' ? 'en-GB' : 'fr-FR';
  return parsed.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function StudentWithdrawal({
  dossier = null,
  onRequestDossier,
  onConfirmWithdrawal,
  onNavigateTab,
  darkMode = false,
  lang = 'fr',
  t = {},
  onNotify,
}) {
  const activeLang = COPY[lang] ? lang : 'fr';
  const isRtl = activeLang === 'ar';

  const strings = useMemo(
    () => ({
      ...COPY[activeLang],
      ...(t?.studentWithdrawal || {}),
      statuses: {
        ...COPY[activeLang].statuses,
        ...(t?.studentWithdrawal?.statuses || {}),
      },
    }),
    [activeLang, t]
  );

  const [requesting, setRequesting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alertBox, setAlertBox] = useState(null);

  const pushAlert = useCallback(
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
    const timer = setTimeout(() => setAlertBox(null), 5500);
    return () => clearTimeout(timer);
  }, [alertBox]);

  const handleRequestClick = async () => {
    if (requesting) return;
    if (typeof onRequestDossier !== 'function') {
      pushAlert('error', strings.requestError);
      return;
    }
    setRequesting(true);
    try {
      await onRequestDossier();
    } catch (err) {
      pushAlert(
        'error',
        err?.response?.data?.message || strings.requestError
      );
    } finally {
      setRequesting(false);
    }
  };

  const handleConfirmSignature = async (signatureData) => {
    if (submitting) return;

    const targetDossierId = dossier?.dossier_id ?? dossier?.id;
    if (!targetDossierId && !dossier?.dossier_number) {
      pushAlert('error', strings.needDossierFirst);
      return;
    }

    setSubmitting(true);
    try {
      if (typeof onConfirmWithdrawal !== 'function') {
        throw new Error(strings.withdrawError);
      }
      await onConfirmWithdrawal({
        signatureData,
        dossierId: targetDossierId,
      });
      pushAlert('success', strings.withdrawnBanner);
    } catch (err) {
      pushAlert(
        'error',
        err?.response?.data?.message || strings.withdrawError
      );
    } finally {
      setSubmitting(false);
    }
  };

  const statusKey = String(dossier?.status || '').toUpperCase();
  const statusLabel = strings.statuses[statusKey] || dossier?.status || '—';
  const isWithdrawn =
    Boolean(dossier?.withdrawal_date) ||
    ['WITHDRAWN', 'SIGNED_RECEPTION', 'DOCUMENTS_UPLOADED', 'ACCEPTED'].includes(
      statusKey
    );

  const ForwardIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <section
      className={`student-withdrawal-page ${darkMode ? 'dark' : ''}`}
      dir={isRtl ? 'rtl' : 'ltr'}
      aria-label={strings.ariaLabel}
    >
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

      <div className="withdrawal-card">
        <div className="section-card-header">
          <div className="section-title-with-icon">
            <FilePlus2 size={20} />
            <h3>{strings.step1Title}</h3>
          </div>
        </div>
        <p className="section-helper-text">{activeLang==="ar"?"يتم تخصيص رقم الملف وتسجيل السحب لدى الإدارة.":activeLang==="en"?"The administration assigns dossier numbers and records withdrawals.":"L’administration attribue le numéro de dossier et enregistre le retrait."}</p>

        {dossier?.dossier_number ? (
          <div className="dossier-summary-box">
            <div className="dossier-summary-item">
              <Hash size={17} />
              <span>
                {strings.dossierReady} <strong>{dossier.dossier_number}</strong>
              </span>
            </div>
            <div className="dossier-summary-item">
              <ShieldCheck size={17} />
              <span>
                {strings.dossierStatusLabel} <strong>{statusLabel}</strong>
              </span>
            </div>
            {dossier?.withdrawal_date && (
              <div className="dossier-summary-item">
                <Calendar size={17} />
                <span>
                  {strings.withdrawalDateLabel}{' '}
                  <strong>{formatDate(dossier.withdrawal_date, activeLang)}</strong>
                </span>
              </div>
            )}
          </div>
        ) : (
          <p role="status">{activeLang==="ar"?"يرجى التواصل مع الإدارة لتخصيص رقم الملف.":activeLang==="en"?"Contact the administration for a dossier number.":"Contactez l’administration pour obtenir votre numéro de dossier."}</p>
        )}
      </div>

      <div className="withdrawal-card">
        <p>{activeLang==="ar"?"يتم تسجيل التوقيع والاستلام بواسطة الإدارة.":activeLang==="en"?"Receipt and signature are recorded by the administration.":"La signature et la remise des documents sont enregistrées par l’administration."}</p>

        {typeof onNavigateTab === 'function' && (
          <div className="withdrawal-actions-row">
            <div className="secondary-nav-links">
              <button
                type="button"
                className="btn-secondary-action"
                onClick={() => onNavigateTab('documents')}
              >
                <span>{strings.goToDocuments}</span>
                <ForwardIcon size={16} />
              </button>
              {isWithdrawn && (
                <button
                  type="button"
                  className="btn-secondary-action"
                  onClick={() => onNavigateTab('upload')}
                >
                  <span>{strings.goToUpload}</span>
                  <ForwardIcon size={16} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}