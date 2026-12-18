import React, { useCallback, useEffect, useState } from 'react';
import {
  User,
  Hash,
  Mail,
  Phone,
  BookOpen,
  CalendarDays,
  Users,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

export default function StudentProfile({
  profile: externalProfile,
  user = null,
  fetchProfile,
  onUpdateProfile,
  darkMode = false,
  onNotify,
  lang = 'fr',
  t = {},
}) {
  const strings = t?.studentUI?.pages?.profile || {};
  const buildInitialProfile = useCallback(
    (src) => {
      const base = src || externalProfile || user || {};
      return {
        full_name:
          base.full_name ||
          base.fullName ||
          [base.first_name, base.last_name].filter(Boolean).join(' ') ||
          base.name ||
          'Étudiant',
        student_number:
          base.student_number || base.matricule || base.student_code || 'Non attribué',
        email: base.email || '',
        phone: base.phone || '',
        specialty:
          base.specialty ||
          base.specialite ||
          base.department_name ||
          '',
        study_level: base.study_level || base.niveau || '',
        group_name: base.group_name || base.groupe || base.group || '',
        academic_year: base.academic_year || '',
      };
    },
    [externalProfile, user]
  );

  const [profileData, setProfileData] = useState(() => buildInitialProfile());
  const [phoneInput, setPhoneInput] = useState(() => buildInitialProfile().phone);
  const [loading, setLoading] = useState(
    !externalProfile && typeof fetchProfile === 'function'
  );
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null); // { type: 'success' | 'error', text: string }

  const notify = useCallback(
    (type, text) => {
      setStatusBanner({ type, text });
      if (typeof onNotify === 'function') {
        onNotify(type, text);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (!statusBanner) return;
    const timer = setTimeout(() => setStatusBanner(null), 5000);
    return () => clearTimeout(timer);
  }, [statusBanner]);

  useEffect(() => {
    const next = buildInitialProfile();
    setProfileData(next);
    setPhoneInput(next.phone);
  }, [buildInitialProfile]);

  useEffect(() => {
    if (externalProfile || typeof fetchProfile !== 'function') return;

    let active = true;
    setLoading(true);
    fetchProfile()
      .then((res) => {
        if (!active) return;
        const resolved = res?.profile || res?.data?.profile || res || {};
        const next = buildInitialProfile(resolved);
        setProfileData(next);
        setPhoneInput(next.phone);
      })
      .catch((err) => {
        if (!active) return;
        notify(
          'error',
          err?.response?.data?.message ||
            err?.message ||
            strings.loadError ||
            'Impossible de charger les informations du profil.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildInitialProfile, externalProfile, fetchProfile, notify]);

  const handleSavePhone = async (e) => {
    e.preventDefault();
    if (saving || typeof onUpdateProfile !== 'function') return;

    const cleanedPhone = phoneInput.trim();
    if (cleanedPhone && !/^[0-9+\-\s()]{6,20}$/.test(cleanedPhone)) {
      notify('error', strings.invalidPhone || 'Veuillez saisir un numéro de téléphone valide.');
      return;
    }

    setSaving(true);
    try {
      const updated = await onUpdateProfile({ phone: cleanedPhone || null });
      const resolvedPhone =
        updated?.phone ?? updated?.profile?.phone ?? cleanedPhone;
      setProfileData((prev) => ({ ...prev, phone: resolvedPhone }));
      setPhoneInput(resolvedPhone || '');
      notify('success', strings.updateSuccess || 'Vos coordonnées ont été mises à jour.');
    } catch (err) {
      notify(
        'error',
        err?.response?.data?.message ||
          err?.message ||
          strings.updateError ||
          'Erreur lors de la mise à jour du profil.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className={`student-profile-page ${darkMode ? 'dark' : ''}`}
      aria-label={strings.aria || 'Mon profil étudiant'}
    >
      {statusBanner && (
        <div className={`page-inline-alert alert-${statusBanner.type}`} role="alert">
          {statusBanner.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {loading ? (
        <div className="student-loading-box" role="status">
          <Loader2 size={26} className="spin-icon" />
          <span>{strings.loading || 'Chargement du profil étudiant...'}</span>
        </div>
      ) : (
        <div className="profile-layout-grid">
          <div className="profile-summary-card">
            <div className="profile-hero">
              <div className="profile-avatar-circle">
                {String(profileData.full_name || 'E')
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <div>
                <span className="profile-badge">
                  <ShieldCheck size={14} />
                  <span>{strings.verified || 'Étudiant vérifié'}</span>
                </span>
                <h3>{profileData.full_name}</h3>
                <p>Matricule : {profileData.student_number}</p>
              </div>
            </div>

            <div className="profile-fields-list">
              <div className="profile-field-row">
                <User size={17} />
                <div>
                  <span className="field-label">{strings.name || 'Nom et prénom'}</span>
                  <strong className="field-value">{profileData.full_name}</strong>
                </div>
              </div>

              <div className="profile-field-row">
                <Hash size={17} />
                <div>
                  <span className="field-label">{strings.matricule || 'Matricule universitaire'}</span>
                  <strong className="field-value">{profileData.student_number}</strong>
                </div>
              </div>

              <div className="profile-field-row">
                <Mail size={17} />
                <div>
                  <span className="field-label">{strings.email || 'Adresse e-mail'}</span>
                  <strong className="field-value">
                    {profileData.email || 'Non renseignée'}
                  </strong>
                </div>
              </div>

              {profileData.specialty && (
                <div className="profile-field-row">
                  <BookOpen size={17} />
                  <div>
                    <span className="field-label">{strings.specialty || 'Spécialité / Département'}</span>
                    <strong className="field-value">{profileData.specialty}</strong>
                  </div>
                </div>
              )}

              {profileData.study_level && (
                <div className="profile-field-row">
                  <BookOpen size={17} />
                  <div>
                    <span className="field-label">{strings.level || 'Niveau d’études'}</span>
                    <strong className="field-value">{profileData.study_level}</strong>
                  </div>
                </div>
              )}

              {profileData.academic_year && (
                <div className="profile-field-row">
                  <CalendarDays size={17} />
                  <div>
                    <span className="field-label">{strings.year || 'Année académique'}</span>
                    <strong className="field-value">{profileData.academic_year}</strong>
                  </div>
                </div>
              )}

              {profileData.group_name && (
                <div className="profile-field-row">
                  <Users size={17} />
                  <div>
                    <span className="field-label">{strings.group || 'Groupe'}</span>
                    <strong className="field-value">{profileData.group_name}</strong>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="profile-contact-card">
            <h3>{strings.contactTitle || 'Coordonnées de contact'}</h3>
            <p className="profile-note-text">
              {strings.contactNote ||
                'Les informations académiques officielles sont gérées par l’administration. Vous pouvez mettre à jour votre numéro de téléphone si nécessaire.'}
            </p>

            <form onSubmit={handleSavePhone} className="profile-contact-form">
              <div className="form-group">
                <label htmlFor="student-phone-input" className="form-label">
                  <Phone size={15} />
                  <span>{strings.phone || 'Numéro de téléphone'}</span>
                </label>
                <input
                  id="student-phone-input"
                  type="tel"
                  className="form-input"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder={strings.phonePlaceholder || 'Ex. : 0550 00 00 00'}
                  disabled={saving || typeof onUpdateProfile !== 'function'}
                />
              </div>

              {typeof onUpdateProfile === 'function' && (
                <button
                  type="submit"
                  className="btn-primary-action"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="spin-icon" />
                      <span>{strings.saving || 'Enregistrement...'}</span>
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      <span>{strings.save || 'Enregistrer le téléphone'}</span>
                    </>
                  )}
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </section>
  );
}