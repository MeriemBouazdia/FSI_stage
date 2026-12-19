import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/api',
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes('/auth/login')
    ) {
      window.dispatchEvent(new Event('fsi:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default apiClient;