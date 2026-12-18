import axios from './axios';

export async function loginUser(credentials) {
  const response = await axios.post('/auth/login', credentials);
  return response.data;
}

export async function getCurrentUser() {
  const response = await axios.get('/auth/me');
  return response.data;
}

export async function updateCurrentProfile(profile) {
  const response = await axios.put('/auth/profile', profile);
  return response.data;
}