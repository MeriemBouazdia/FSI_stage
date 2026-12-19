// In-memory query adapter: NEVER connects to PostgreSQL or mutates real records.
import bcrypt from 'bcryptjs';
import {pool} from '../src/config/db.js';
const hash=await bcrypt.hash('FixturePassword123!',4);
export const users=[
 {user_id:1,full_name:'Test Admin',email:'admin@example.test',role:'ADMIN',is_active:true,password_hash:hash},
 {user_id:2,full_name:'Test Student',email:'student@example.test',role:'STUDENT',is_active:true,password_hash:hash},
 {user_id:3,full_name:'Test Supervisor',email:'supervisor@example.test',role:'SUPERVISOR',is_active:true,password_hash:hash},
 {user_id:4,full_name:'Test Responsable',email:'responsable@example.test',role:'RESPONSABLE',is_active:true,password_hash:hash}
];
export const calls=[];
function result(rows=[]){return {rows,rowCount:rows.length}}
export async function fakeQuery(sql,params=[]){
 sql=sql.trim();calls.push({sql,params});
 if(sql.startsWith('SELECT current_database'))return result([{name:'gestion_stages'}]);
 if(sql.includes('FROM users WHERE lower(email)'))return result(users.filter(u=>u.email.toLowerCase()===params[0].toLowerCase()));
 if(sql.includes('FROM users WHERE user_id=$1'))return result(users.filter(u=>u.user_id===Number(params[0])));
 if(sql.includes('u.user_id AS id,u.full_name AS nom,u.email,u.phone,u.role'))return result(users.filter(u=>u.user_id===Number(params[0])).map(u=>({id:u.user_id,nom:u.full_name,email:u.email,db_role:u.role,actif:u.is_active,studentId:u.role==='STUDENT'?20:null,matricule:'TEST-20',niveau:'Master',anneeAcademique:'2026/2027',departement:'Informatique'})));
 if(sql.includes('SELECT department_id,department_name'))return result([{department_id:1,department_name:'Informatique'}]);
 if(sql.includes('SELECT department_id FROM departments'))return result([{department_id:1}]);
 if(sql.includes('INSERT INTO users')){const u={user_id:users.length+1,full_name:params[0],email:params[1],password_hash:params[2],role:'STUDENT',is_active:true};users.push(u);return result([{user_id:u.user_id}]);}
 if(sql.includes('INSERT INTO students'))return result([]);
 if(sql.includes('SELECT notification_id AS id'))return result([{id:8,title:'Test',message:'Fixture notification',is_read:false}]);
 if(sql.includes('RETURNING notification_id'))return result(Number(params[0])===8&&Number(params[1])===2?[{notification_id:8}]:[]);
 if(sql.includes('UPDATE notifications'))return {rows:[],rowCount:1};
 if(sql.includes('SELECT supervisor_id,department_id FROM supervisors'))return result([{supervisor_id:30,department_id:1}]);
 if(sql.includes('SELECT COUNT')&&sql.includes('AS count')&&!sql.includes('GROUP BY'))return result([{count:2}]);
 if(sql.includes('GROUP BY t.transmission_id'))return result([]);
 if(sql.includes('AS students,')&&sql.includes('AS transmissions'))return result([{students:1,supervisors:1,internships:2,transmissions:3}]);
 if(sql.includes('FROM transmissions GROUP BY status'))return result([{status:'sent',count:3}]);
 if(sql.includes('AS admins,')&&sql.includes('AS distributed'))return result([{students:1,supervisors:1,admins:1,documents:2,distributed:1,returned:0,held:1,available:3,pending_requests:2,pending_applications:1}]);
 if(sql.startsWith('SELECT')||sql.startsWith('(SELECT'))return result([]);
 if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return result();
 if(sql.includes('UPDATE users SET password_hash')){const u=users.find(u=>u.user_id===params[1]);if(!u||u.password_hash!==params[2])return result();u.password_hash=params[0];return {rows:[],rowCount:1}}
 throw Error('Unexpected fixture SQL: '+sql.slice(0,110));
}
pool.query=fakeQuery;
pool.connect=async()=>({query:fakeQuery,release(){}});
