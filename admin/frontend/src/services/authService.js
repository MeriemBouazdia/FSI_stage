import { http } from "./api";
import { login,getSession,register } from "../../../../shared/auth-client.mjs";
export const authService = {
  login, me:getSession,
  register: data=>register({fullName:data.nom,email:data.email,password:data.password,level:data.niveau,registrationNumber:data.numeroInscription,departmentId:data.departmentId}),
  updateProfile: (_id,data)=>http.put("/auth/profile",data).then(r=>r.data),
};
