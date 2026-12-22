import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './config/db.js';
import authRoutes from './modules/auth/auth.routes.js';
import documentRoutes from './modules/documents/documents.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import requestRoutes from './modules/internships/requests.routes.js';
import operationsRoutes from './modules/reports/operations.routes.js';
import supervisionRoutes from './modules/internships/supervision.routes.js';
import requiredDocumentRoutes from './modules/documents/requiredDocuments.routes.js';
import officialStudentListRoutes from './modules/admin/officialStudentLists.routes.js';
import academicRoutes from './modules/admin/academic.routes.js';
import placementsRoutes from './modules/internships/placements.routes.js';
import responsableRoutes from './modules/responsable/responsable.routes.js';
import notificationRoutes from './modules/notifications/notifications.routes.cjs';
import encadreurRoutes from './modules/encadreur/encadreur.routes.cjs';
import { mountDocs } from './routes/docs.js';
import session from './middleware/session.cjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
const admin = path.join(root,'frontend/admin/dist');
const student = path.join(root,'frontend/student/dist');
const supervisor = path.join(root,'frontend/encadreur/out');
export const app = express();
app.disable('x-powered-by');
if(process.env.NODE_ENV==='production'&&(!process.env.PUBLIC_ORIGIN?.startsWith('https://')||process.env.COOKIE_SECURE!=='true'))throw new Error('Production requires HTTPS PUBLIC_ORIGIN and COOKIE_SECURE=true.');
app.use(helmet({contentSecurityPolicy:{directives:{
  defaultSrc:["'self'"], scriptSrc:["'self'","'unsafe-inline'"], styleSrc:["'self'","'unsafe-inline'"],
  imgSrc:["'self'","data:","blob:"], connectSrc:["'self'"], upgradeInsecureRequests:null
}}, crossOriginEmbedderPolicy:false}));
app.use('/api',(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if (!['GET','HEAD','OPTIONS'].includes(req.method)) {
    const permittedOrigin=process.env.PUBLIC_ORIGIN || `http://${req.headers.host}`;
    if(req.headers['sec-fetch-site']==='cross-site' || (req.headers.origin && req.headers.origin!==permittedOrigin)) return res.status(403).json({message:'Origine interdite.'});
  }
  next();
});
app.use(express.json({limit:'1mb'}));
const authLimit=rateLimit({windowMs:15*60*1000,max:30,standardHeaders:true,legacyHeaders:false});
app.use(['/api','/api/v1'].flatMap(p=>['/auth/login','/auth/register','/auth/password'].map(r=>p+r)),authLimit);
const mounts=[['/auth',authRoutes],['/documents',documentRoutes],['/required-documents',requiredDocumentRoutes],['/official-student-lists',officialStudentListRoutes],['/users',usersRoutes],['/requests',requestRoutes],['/operations',operationsRoutes],['/stats',operationsRoutes],['/supervision',supervisionRoutes],['/notifications',notificationRoutes],['/encadreur',encadreurRoutes],['/responsable',responsableRoutes],['/academic',academicRoutes],['',placementsRoutes]];
const api=express.Router();
for(const [path,router] of mounts) api.use(path||'/',router);
app.use('/api/v1',api);
mountDocs(app,mounts);
app.use('/api',api); // compatibilité avec les frontends existants
app.get(['/api/health','/api/v1/health'],(_req,res)=>res.json({status:'ok',service:'FSI Stage API'}));
app.get(['/api/ready','/api/v1/ready'],async (_req,res)=>{try{const q=await pool.query('SELECT current_database() AS name');res.status(q.rows[0].name==='gestion_stages'?200:503).json({ready:q.rows[0].name==='gestion_stages'});}catch{res.status(503).json({ready:false});}});
app.use('/api',(_req,res)=>res.status(404).json({message:'Endpoint introuvable.'}));
const guarded = role => async (req,res,next)=>{
  if (/\.(js|css|svg|png|ico|woff2?|txt|json|rsc|map)$/.test(req.path)) return next();
  try{
    const user=await session.resolveUser(req);
    if(!user)return res.redirect('/login');
    if(user.role!==role)return res.redirect('/dashboard');
    res.set('Cache-Control','no-store');next();
  }catch(err){next(err);}
};
app.get(['/student/login','/student/register','/encadreur/login','/encadreur/register'],(_req,res)=>res.redirect('/login'));
app.get(['/student','/student/'],(_req,res)=>res.redirect('/student/dashboard'));
app.get(['/encadreur','/encadreur/'],(_req,res)=>res.redirect('/encadreur/dashboard/'));
app.use('/student',guarded('etudiant'),express.static(student),(_req,res)=>res.sendFile(path.join(student,'index.html')));
app.use('/encadreur',guarded('encadrant'),express.static(supervisor),(_req,res)=>res.status(404).send('Page introuvable.'));
app.get('/admin/dashboard',guarded('admin'),(_req,res)=>res.sendFile(path.join(admin,'index.html')));
app.get('/responsable/dashboard',guarded('responsable'),(_req,res)=>res.sendFile(path.join(admin,'index.html')));
app.use(express.static(admin));
app.get('*',(_req,res)=>res.sendFile(path.join(admin,'index.html')));
app.use((err,_req,res,_next)=>{
  if(res.headersSent) return _next(err);
  const status=err.code==='LIMIT_FILE_SIZE'?413:err.code==='23505'?409:err.code==='23503'||err.code==='22P02'||err.code==='23514'?400:(err.status>=400&&err.status<600?err.status:500);
  if(status>=500) console.error(err.code||err.name,err.message);
  res.status(status).json({message:status>=500?'Erreur interne du serveur.':err.code==='23505'?'Une valeur existe déjà.':err.code==='23503'||err.code==='22P02'||err.code==='23514'?'Données incompatibles.':err.message});
});
