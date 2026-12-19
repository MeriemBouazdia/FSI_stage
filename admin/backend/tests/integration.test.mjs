import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {users,calls} from './fixture.mjs';
import {app} from '../src/server.js';
import {destination} from '../../../shared/auth-client.mjs';
let server,base;
before(async()=>{server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port});
after(()=>new Promise(r=>server.close(r)));
async function call(path,{method='GET',cookie,body,origin,html=false}={}){
 const headers={};if(cookie)headers.Cookie=cookie;if(body){headers['Content-Type']='application/json'}if(origin)headers.Origin=origin;if(html)headers.Accept='text/html';
 const r=await fetch(base+path,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'manual'});
 return {status:r.status,cookie:r.headers.get('set-cookie'),location:r.headers.get('location'),body:await (r.headers.get('content-type')?.includes('json')?r.json():r.text())};
}
async function logIn(role,password='FixturePassword123!'){
 return call('/api/auth/login',{method:'POST',body:{email:role+'@example.test',password,role:'ADMIN'}});
}
const cookies={};
test('one login derives all four canonical roles and destination from database, ignores submitted role',async()=>{
 const paths={admin:'/admin/dashboard',student:'/student/dashboard',supervisor:'/encadreur/dashboard/',responsable:'/responsable/dashboard'};
 for(const [role,path] of Object.entries(paths)){
  const login=await logIn(role);assert.equal(login.status,200);assert.match(login.cookie,/HttpOnly/i);assert.match(login.cookie,/SameSite=Lax/i);
  assert.equal(login.body.token,undefined);assert.equal(destination(login.body.user),path);
  cookies[role]=login.cookie.split(';')[0];
  const me=await call('/api/auth/me',{cookie:cookies[role]});assert.equal(me.status,200);assert.equal(destination(me.body),path);
 }
});
test('wrong password, malformed credentials and anonymous API denied',async()=>{
 assert.equal((await logIn('student','bad')).status,401);
 assert.equal((await call('/api/auth/login',{method:'POST',body:{email:[],password:7}})).status,400);
 assert.equal((await call('/api/auth/me')).status,401);
 assert.equal((await call('/api/users')).status,401);
});
test('all four dashboard endpoints load only with the correct role',async()=>{
 const routes={admin:'/api/operations/dashboard',student:'/api/documents/mine',supervisor:'/api/encadreur/dashboard',responsable:'/api/responsable/dashboard'};
 for(const [role,route] of Object.entries(routes)){
  assert.equal((await call(route,{cookie:cookies[role]})).status,200,role);
  for(const other of Object.keys(routes).filter(r=>r!==role))assert.equal((await call(route,{cookie:cookies[other]})).status,403,role+'/'+other);
 }
});
test('server HTML route protection and legacy login redirect',async()=>{
 for(const url of ['/admin/dashboard','/student/dashboard','/encadreur/dashboard/','/responsable/dashboard']){
  assert.equal((await call(url,{html:true})).location,'/login');
 }
 assert.equal((await call('/student/dashboard',{cookie:cookies.admin,html:true})).location,'/dashboard');
 assert.equal((await call('/encadreur/login',{html:true})).location,'/login');
});
test('privilege escalation via users PUT and document review denied; Responsable cannot manage users',async()=>{
 for(const role of ['student','supervisor','responsable']){
  assert.equal((await call('/api/users/1',{method:'PUT',cookie:cookies[role],body:{nom:'x',email:'x@example.test'}})).status,403);
  assert.equal((await call('/api/documents/1/review',{method:'PATCH',cookie:cookies[role],body:{statut:'acceptee'}})).status,403);
 }
 assert.equal((await call('/api/stages',{cookie:cookies.responsable})).status,200);
 assert.equal((await call('/api/applications',{cookie:cookies.responsable})).status,200);
});
test('notifications use own account, no cross-account read and no foreign ID update',async()=>{
 assert.equal((await call('/api/notifications',{cookie:cookies.student})).status,200);
 const q=calls.findLast(x=>x.sql.includes('SELECT notification_id AS id'));assert.deepEqual(q.params,[2]);
 assert.equal((await call('/api/notifications/8/read',{method:'PATCH',cookie:cookies.student})).status,200);
 assert.equal((await call('/api/notifications/8/read',{method:'PATCH',cookie:cookies.supervisor})).status,404);
 assert.equal((await call('/api/notifications/8/read',{method:'PATCH',cookie:cookies.student,origin:'https://unrelated.example'})).status,403);
});
test('registration always creates STUDENT with matricule; missing fields rejected',async()=>{
 const reg=await call('/api/auth/register',{method:'POST',body:{fullName:'New Student',email:'new@example.test',password:'Registered123!',registrationNumber:'M123',level:'Licence',departmentId:1,role:'SUPERVISOR'}});
 assert.equal(reg.status,201);assert.equal(reg.body.user.dbRole,'STUDENT');assert.ok(reg.cookie);
 assert.equal((await call('/api/auth/register',{method:'POST',body:{email:'bad@example.test',password:'Registered123!'}})).status,400);
});
test('disabled accounts and changed database roles are enforced without new login',async()=>{
 users[1].is_active=false;
 assert.equal((await call('/api/auth/me',{cookie:cookies.student})).status,401);
 assert.equal((await logIn('student')).status,401);
 users[1].is_active=true;
 users[3].role='STUDENT';
 assert.equal((await call('/api/responsable/dashboard',{cookie:cookies.responsable})).status,403);
 users[3].role='RESPONSABLE';
});
test('logout invalidates the old session on the server',async()=>{
 const logout=await call('/api/auth/logout',{method:'POST',cookie:cookies.admin});
 assert.equal(logout.status,204);assert.match(logout.cookie,/Expires=/i);
 assert.equal((await call('/api/auth/me',{cookie:cookies.admin})).status,401);
});
test('password change rotates session and rejects old password',async()=>{
 const a=await logIn('admin'),b=await logIn('admin');
 const oldA=a.cookie.split(';')[0],oldB=b.cookie.split(';')[0];
 const r=await call('/api/auth/password',{method:'PUT',cookie:oldA,body:{current:'FixturePassword123!',next:'NewFixturePass123!'}});
 assert.equal(r.status,200);assert.equal((await call('/api/auth/me',{cookie:oldB})).status,401);
 assert.equal((await logIn('admin')).status,401);
 assert.equal((await logIn('admin','NewFixturePass123!')).status,200);
});
