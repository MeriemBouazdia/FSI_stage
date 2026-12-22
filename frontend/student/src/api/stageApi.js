import { loginUser } from './authService';

export async function authLogin(email, password) {
  return loginUser({ email, password });
}