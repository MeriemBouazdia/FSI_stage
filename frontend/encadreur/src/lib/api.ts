import axios from "axios";
import {goToLogin} from "../../../../shared/auth-client.mjs";
export const api=axios.create({baseURL:"/api"});
api.interceptors.response.use(response=>response,error=>{
 if(error.response?.status===401&&typeof window!=="undefined")goToLogin();
 return Promise.reject(error);
});
