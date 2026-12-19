import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './config/db.js';
import authRoutes from './routes/auth.js';
import documentRoutes from './routes/documents.js';
import usersRoutes from './routes/users.js';
import requestRoutes from './routes/requests.js';
import operationsRoutes from './routes/operations.js';
import supervisionRoutes from './routes/supervision.js';
import requiredDocumentRoutes from './routes/requiredDocuments.js';
import officialStudentListRoutes from './routes/officialStudentLists.js';
import academicRoutes from './routes/academic.js';
import placementsRoutes from './routes/placements.js';
import responsableRoutes from './routes/responsable.js';
import notificationRoutes from '../../../Etudiant/backend/routes/notificationRoutes.js';
import encadreurRoutes from '../../../Encadreur-New/backend/src/routes/encadreurRoutes.js';
import session from './security/session.cjs';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const admin = path.join(root,'admin/frontend/dist');
const student = path.join(root,'Etudiant/frontend/dist');
const supervisor = path.join(root,'Encadreur-New/frontend/out');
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
app.use(['/api/auth/login','/api/auth/register','/api/auth/password'],authLimit);
app.use('/api/auth',authRoutes);
app.use('/api/documents',documentRoutes);
app.use('/api/required-documents',requiredDocumentRoutes);
app.use('/api/official-student-lists',officialStudentListRoutes);
app.use('/api/users',usersRoutes);
app.use('/api/requests',requestRoutes);
app.use('/api/operations',operationsRoutes);
app.use('/api/stats',operationsRoutes);
app.use('/api/supervision',supervisionRoutes);
app.use('/api/notifications',notificationRoutes);
app.use('/api/encadreur',encadreurRoutes);
app.use('/api/responsable',responsableRoutes);
app.use('/api/academic',academicRoutes);
app.use('/api',placementsRoutes);
app.get('/api/health',(_req,res)=>res.json({status:'ok',service:'FSI Stage API'}));
app.get('/api/ready',async (_req,res)=>{try{const q=await pool.query('SELECT current_database() AS name');res.status(q.rows[0].name==='gestion_stages'?200:503).json({ready:q.rows[0].name==='gestion_stages'});}catch{res.status(503).json({ready:false});}});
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
export function start(){const port=Number(process.env.PORT||5000);return app.listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`FSI Stage: http://localhost:${port}`));}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) start();
