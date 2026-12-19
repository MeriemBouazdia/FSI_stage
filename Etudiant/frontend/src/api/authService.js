import axios from './axios';
import {login,getSession} from "../../../../shared/auth-client.mjs";
export const loginUser=credentials=>login(credentials.email,credentials.password);
export const getCurrentUser=getSession;
export async function updateCurrentProfile(profile){return (await axios.put('/auth/profile',profile)).data;}
