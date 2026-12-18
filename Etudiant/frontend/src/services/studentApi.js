import apiClient from '../api/axios';
import { updateCurrentProfile } from '../api/authService';

const notificationClient = async (path, options = {}) => {
  const baseURL =
    import.meta.env.VITE_STUDENT_API_URL || 'http://localhost:5001/api';
  const token = localStorage.getItem('token');
  const response = await fetch(`${baseURL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event('fsi:unauthorized'));
    }
    throw new Error(data?.message || `Erreur serveur (${response.status}).`);
  }
  return data;
};

function normalizeProfile(user) {
  return {
    ...user,
    full_name: user?.full_name || user?.nom || '',
    student_number: user?.student_number || user?.matricule || '',
    study_level: user?.study_level || user?.niveau || '',
    academic_year: user?.academic_year || user?.anneeAcademique || '',
    department_name: user?.department_name || user?.departement || '',
    phone: user?.phone || user?.telephone || '',
  };
}

function getDownloadName(disposition, fallback) {
  const encoded = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) return decodeURIComponent(encoded.replace(/"/g, ''));
  return disposition?.match(/filename="?([^";]+)"?/i)?.[1] || fallback;
}

export function createStudentApi(user) {
  return {
    async getProfile() {
      const { data } = await apiClient.get('/auth/me');
      return { profile: normalizeProfile(data) };
    },

    async updateProfile(payload) {
      const { data } = await updateCurrentProfile({
        nom: user?.nom || user?.full_name || '',
        email: user?.email || '',
        telephone: payload.phone ?? '',
      });
      return { ...normalizeProfile(data), phone: data.phone || data.telephone || null };
    },

    async getDossiers() {
      const { data } = await apiClient.get('/operations/tracking');
      return { dossiers: data, activeDossier: data[0] || null };
    },

    async getInternships() {
      const { data } = await apiClient.get('/supervision/mine');
      return data;
    },

    async getDocuments() {
      const { data } = await apiClient.get('/required-documents');
      return data.map((item) => ({
        ...item,
        title: item.documentName,
        code: item.category,
        status: 'AVAILABLE',
        file_name: `${item.documentName}.pdf`,
      }));
    },

    async downloadDocument(item) {
      const response = await apiClient.get(
        `/required-documents/${encodeURIComponent(item.id)}/file`,
        { params: { download: 'true' }, responseType: 'blob' }
      );
      const fileName = getDownloadName(
        response.headers['content-disposition'],
        `${item.documentName || item.title || 'document'}.pdf`
      );
      return { blob: response.data, fileName };
    },

    async getSubmissions() {
      const { data } = await apiClient.get('/documents/mine');
      return data.map((item) => ({
        ...item,
        document_name: item.code,
        file_name: item.nomFichier,
        uploaded_at: item.dateDepot,
        status: item.statut,
        comment: item.commentaire,
        verification_status: item.verificationStatus,
        verification_details: item.verificationDetails,
      }));
    },

    async uploadSignedDocument({ documentCode, file }) {
      const formData = new FormData();
      formData.append('code', documentCode);
      formData.append('file', file);
      const { data } = await apiClient.post('/documents', formData);
      return {
        submission: {
          ...data,
          document_name: data.code,
          file_name: data.nomFichier,
          uploaded_at: data.dateDepot,
          status: data.statut,
        },
      };
    },

    async getTracking() {
      const { data } = await apiClient.get('/operations/tracking');
      return data;
    },

    async requestDossier() {
      // Future integration contract:
      // POST /api/dossiers/request
      // No backend endpoint is implemented yet. Request data is ownership-scoped
      // from the authenticated student; a returned dossier number must come from
      // a transaction that reserves an available document_sheets row.
      throw new Error(
        'La demande de numéro de dossier n’est pas encore exposée par le backend étudiant.'
      );
    },

    async confirmWithdrawal({ dossierId, signatureData }) {
      // Future integration contract:
      // POST /api/dossiers/:dossierId/withdraw
      // JSON body: { signatureData: data:image/png;base64,... }
      // The signature must be stored by the backend and linked to
      // document_distributions.signature_data.
      void dossierId;
      void signatureData;
      throw new Error(
        'La confirmation de retrait n’est pas encore exposée par le backend étudiant.'
      );
    },

    async getNotifications() {
      return notificationClient('/notifications');
    },

    async markNotificationRead(notificationId) {
      return notificationClient(
        `/notifications/${encodeURIComponent(notificationId)}/read`,
        { method: 'PATCH' }
      );
    },

    async markAllNotificationsRead() {
      return notificationClient('/notifications/read-all', { method: 'PATCH' });
    },
  };
}
