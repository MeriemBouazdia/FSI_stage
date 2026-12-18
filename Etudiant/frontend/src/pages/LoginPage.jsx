import React, { useState } from 'react';
import { authLogin } from '../api/stageApi';
import '../styles/auth.css';

export default function LoginPage({ t, onLoginSuccess, onNavigate }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const session = await authLogin(email, password);
      if (session?.user?.role !== 'etudiant' || !session?.token) {
        throw new Error('Cette application est réservée aux comptes étudiants.');
      }
      onLoginSuccess(session);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Connexion impossible. Vérifiez vos identifiants.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-box">
        <h2>{t.loginBtn}</h2>
        <p className="auth-subtitle">Connectez-vous avec votre compte étudiant FSI Stage.</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Adresse e-mail de votre compte"
              autoComplete="username"
              required
            />
          </div>

          <div className="auth-field">
            <label>Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <button className="auth-back-btn" onClick={() => onNavigate('home')}>
          ← Retour à l'accueil
        </button>
      </div>
    </div>
  );
}