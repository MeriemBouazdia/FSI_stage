const crypto = require('node:crypto');
const pool = require('../config/pool.cjs');
const roles = Object.freeze({ ADMIN: 'admin', STUDENT: 'etudiant', SUPERVISOR: 'encadrant', RESPONSABLE: 'responsable' });
const sessions = new Map();
const COOKIE = 'fsi_session';
const duration = 8 * 60 * 60 * 1000;
const digest = token => crypto.createHash('sha256').update(token).digest('hex');
const cookieOptions = () => ({ httpOnly: true, secure: process.env.COOKIE_SECURE === 'true', sameSite: 'lax', path: '/' });
function tokenFrom(req) {
  return (req.headers.cookie || '').split(';').map(p => p.trim()).find(p => p.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
}
function revoke(req) {
  const token = tokenFrom(req);
  if (token) sessions.delete(digest(token));
}
function revokeUser(id) {
  for (const [key, session] of sessions) if (session.id === Number(id)) sessions.delete(key);
}
function issue(req, res, id) {
  revoke(req);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(digest(token), { id: Number(id), expires: Date.now() + duration });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: duration });
}
function logout(req, res) {
  revoke(req);
  res.clearCookie(COOKIE, cookieOptions());
}
setInterval(() => {
  for (const [key, session] of sessions) if (session.expires <= Date.now()) sessions.delete(key);
}, 60000).unref();
async function resolveUser(req,database=pool) {
  const token=tokenFrom(req);
  const key=token&&/^[a-f0-9]{64}$/.test(token)?digest(token):null;
  const session=key&&sessions.get(key);
  if(!session||session.expires<=Date.now()){if(key)sessions.delete(key);return null;}
  const result=await database.query('SELECT user_id,full_name,email,role::text AS role,is_active FROM users WHERE user_id=$1',[session.id]);
  const row=result.rows[0];
  if(!row?.is_active||!Object.hasOwn(roles,row.role)){sessions.delete(key);return null;}
  return {...row,id:row.user_id,dbRole:row.role,role:roles[row.role]};
}
function createAuthenticate(database=pool){
 return async(req,res,next)=>{
   try{const user=await resolveUser(req,database);if(!user)return res.status(401).json({message:'Session invalide ou expirée.'});req.user=user;next();}
   catch(err){next(err);}
 };
}
const requireAuth = createAuthenticate();
const allowRoles = (...allowed) => (req,res,next) => allowed.includes(req.user?.role) ? next() : res.status(403).json({message:'Accès interdit.'});
module.exports = { roles, issue, logout, revokeUser, requireAuth, allowRoles, createAuthenticate, resolveUser };
