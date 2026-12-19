// One browser-side authentication contract. Cookie is deliberately inaccessible to JS.
export const rolePaths = Object.freeze({ADMIN:'/admin/dashboard',STUDENT:'/student/dashboard',SUPERVISOR:'/encadreur/dashboard/',RESPONSABLE:'/responsable/dashboard'});
export function destination(user) { return Object.hasOwn(rolePaths,user?.dbRole) ? rolePaths[user.dbRole] : '/login'; }
export async function authRequest(path,method='GET',body) {
  const response = await fetch('/api/auth'+path,{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
  const data = response.status===204?null:await response.json().catch(()=>null);
  if (!response.ok) throw Object.assign(new Error(data?.message||'Authentication service unavailable.'),{status:response.status});
  return data;
}
export const getSession=()=>authRequest('/me');
export const login=(email,password)=>authRequest('/login','POST',{email,password});
export const register=data=>authRequest('/register','POST',data);
export const logout=()=>authRequest('/logout','POST');
export const changePassword=(current,next)=>authRequest('/password','PUT',{current,next});
export function goToWorkspace(user){window.location.replace(destination(user));}
export function goToLogin(){window.location.replace('/login');}
