import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { pool } from '../../config/db.js';
import { requireAuth,allowRoles } from '../../middleware/auth.js';
const router=Router();
const manage=allowRoles('admin','responsable');
const storage=path.resolve(process.env.UPLOAD_DIR||fileURLToPath(new URL('../../../uploads/',import.meta.url)),'placements');
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1,fields:5}});
const fail=(status,message)=>Object.assign(new Error(message),{status});
const id=v=>/^[1-9]\d*$/.test(String(v))&&Number(v)<=2147483647;
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const query=fn=>async(req,res,next)=>{try{await fn(req,res)}catch(e){next(e)}};
const tx=async fn=>{const c=await pool.connect();try{await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e}finally{c.release()}};
const savePdf=async(file,max)=>{if(!file||file.size>max||file.mimetype!=='application/pdf'||file.buffer.subarray(0,5).toString()!=='%PDF-'||!file.buffer.subarray(-1024).toString().includes('%%EOF'))throw fail(400,'Fichier PDF invalide.');await fs.mkdir(storage,{recursive:true});const name=randomUUID()+'.pdf';await fs.writeFile(path.join(storage,name),file.buffer,{flag:'wx'});return name;};
const download=(res,name,title)=>{if(!/^[0-9a-f-]{36}\.pdf$/.test(name||''))throw fail(404,'Fichier non disponible dans le stockage local.');res.download(path.join(storage,name),title);};
const cleanFile=async name=>{if(name)await fs.unlink(path.join(storage,name)).catch(()=>{})};

const selection=`SELECT o.offer_id AS id,o.title AS titre,COALESCE(o.domain,'') AS domaine,o.description,o.available_positions AS places,
 o.company_id AS "companyId",c.company_name AS company,o.start_date::text AS debut,o.end_date::text AS fin,
 CASE WHEN o.start_date IS NOT NULL AND o.end_date IS NOT NULL THEN (o.end_date-o.start_date+1)::text||' jours' ELSE 'À préciser' END AS duree,
 c.company_name AS type,CASE WHEN o.status='OPEN' THEN 'ouverte' ELSE 'cloturee' END AS etat,o.status::text AS status
 FROM internship_offers o JOIN companies c ON c.company_id=o.company_id`;
router.get('/companies',requireAuth,manage,query(async(req,res)=>res.json((await pool.query('SELECT company_id,company_name FROM companies ORDER BY company_name')).rows)));
router.get('/stages',requireAuth,allowRoles('etudiant','admin','responsable'),query(async(req,res)=>res.json((await pool.query(selection+(req.user.role==='etudiant'?" WHERE o.status='OPEN'":"")+' ORDER BY o.created_at DESC')).rows)));
router.get('/stages/:id',requireAuth,allowRoles('etudiant','admin','responsable'),query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');
 const r=await pool.query(selection+' WHERE o.offer_id=$1'+(req.user.role==='etudiant'?" AND o.status='OPEN'":""),[req.params.id]);if(!r.rowCount)throw fail(404,'Offre introuvable.');res.json(r.rows[0]);
}));
function offer(body){
 const {titre,description,domaine='',places,companyId,debut,fin}=body;
 if(typeof titre!=='string'||!titre.trim()||titre.length>200||typeof description!=='string'||!description.trim()||description.length>10000||typeof domaine!=='string'||domaine.length>100||!id(companyId)||!id(places)||!validDate(debut)||!validDate(fin)||fin<debut)throw fail(400,'Titre, société, dates, description et places valides requis.');
 return [titre.trim(),description.trim(),domaine.trim(),Number(places),Number(companyId),debut,fin];
}
router.post('/stages',requireAuth,manage,query(async(req,res)=>{
 const r=await pool.query("INSERT INTO internship_offers(title,description,domain,available_positions,company_id,start_date,end_date,created_by,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,NOW()) RETURNING offer_id AS id",[...offer(req.body),req.user.id]);res.status(201).json(r.rows[0]);
}));
router.put('/stages/:id',requireAuth,manage,query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');
 const r=await tx(async c=>{
  const locked=await c.query('SELECT offer_id FROM internship_offers WHERE offer_id=$1 FOR UPDATE',[req.params.id]);if(!locked.rowCount)throw fail(404,'Offre introuvable.');
  const values=offer(req.body);
  const count=await c.query("SELECT COUNT(*)::int AS n FROM applications WHERE offer_id=$1 AND status='ACCEPTED'",[req.params.id]);if(count.rows[0].n>values[3])throw fail(409,'Places insuffisantes pour les candidatures acceptées.');
  return c.query('UPDATE internship_offers SET title=$1,description=$2,domain=$3,available_positions=$4,company_id=$5,start_date=$6,end_date=$7 WHERE offer_id=$8 RETURNING offer_id AS id',[...values,req.params.id]);
 });res.json(r.rows[0]);
}));
router.patch('/stages/:id/etat',requireAuth,manage,query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');
 const r=await pool.query("UPDATE internship_offers SET status=CASE WHEN status='OPEN' THEN 'CLOSED'::offer_status ELSE 'OPEN'::offer_status END WHERE offer_id=$1 AND status<>'CANCELLED' RETURNING offer_id AS id,status",[req.params.id]);if(!r.rowCount)throw fail(404,'Offre non modifiable.');res.json(r.rows[0]);
}));
router.delete('/stages/:id',requireAuth,manage,query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');
 const r=await pool.query("UPDATE internship_offers SET status='CANCELLED' WHERE offer_id=$1 RETURNING offer_id AS id",[req.params.id]);if(!r.rowCount)throw fail(404,'Offre introuvable.');res.json(r.rows[0]);
}));
const applications=`SELECT a.application_id AS id,o.title AS titre,a.offer_id AS "stageId",u.user_id AS "etudiantId",u.full_name AS etudiant,a.cv_url AS "storedCv",
 CASE a.status WHEN 'PENDING' THEN 'en_attente' WHEN 'ACCEPTED' THEN 'acceptee' WHEN 'REJECTED' THEN 'refusee' ELSE 'retiree' END AS statut
 FROM applications a JOIN internship_offers o ON o.offer_id=a.offer_id JOIN students s ON s.student_id=a.student_id JOIN users u ON u.user_id=s.user_id`;
const safeApps=rows=>rows.map(({storedCv,...r})=>({...r,cv:storedCv?'CV PDF':'',hasCv:!!storedCv}));
router.get('/applications',requireAuth,manage,query(async(req,res)=>res.json(safeApps((await pool.query(applications+' ORDER BY a.applied_at DESC')).rows))));
router.get('/applications/mine',requireAuth,allowRoles('etudiant'),query(async(req,res)=>res.json(safeApps((await pool.query(applications+' WHERE u.user_id=$1 ORDER BY a.applied_at DESC',[req.user.id])).rows))));
router.get('/applications/:id/cv',requireAuth,allowRoles('etudiant','admin','responsable'),query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');
 const r=await pool.query(applications+' WHERE a.application_id=$1 AND ($2::text IN (\'admin\',\'responsable\') OR u.user_id=$3)',[req.params.id,req.user.role,req.user.id]);
 if(!r.rowCount)throw fail(404,'Candidature introuvable.');download(res,r.rows[0].storedCv,'CV.pdf');
}));
router.post('/stages/:id/apply',requireAuth,allowRoles('etudiant'),upload.single('cv'),query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');
 let name;try{name=await savePdf(req.file,5*1024*1024);
 const r=await tx(async c=>{
  const o=await c.query("SELECT offer_id FROM internship_offers WHERE offer_id=$1 AND status='OPEN' FOR SHARE",[req.params.id]);if(!o.rowCount)throw fail(409,'Offre fermée.');
  const s=await c.query('SELECT student_id FROM students WHERE user_id=$1',[req.user.id]);if(!s.rowCount)throw fail(403,'Profil étudiant requis.');
  const r=await c.query('INSERT INTO applications(student_id,offer_id,cv_url) VALUES($1,$2,$3) RETURNING application_id AS id',[s.rows[0].student_id,req.params.id,name]);
  await c.query("INSERT INTO notifications(user_id,title,message) SELECT user_id,'Nouvelle candidature','Une candidature est disponible.' FROM users WHERE role IN ('ADMIN','RESPONSABLE') AND is_active");return r.rows[0];
 });res.status(201).json(r);}catch(e){await cleanFile(name);throw e}
}));
router.patch('/applications/:id',requireAuth,manage,query(async(req,res)=>{
 if(!id(req.params.id)||!['acceptee','refusee'].includes(req.body.statut))throw fail(400,'Décision invalide.');
 const status=req.body.statut==='acceptee'?'ACCEPTED':'REJECTED';
 const result=await tx(async c=>{
  const initial=await c.query('SELECT offer_id FROM applications WHERE application_id=$1',[req.params.id]);if(!initial.rowCount)throw fail(404,'Candidature introuvable.');
  const o=await c.query('SELECT * FROM internship_offers WHERE offer_id=$1 FOR UPDATE',[initial.rows[0].offer_id]);
  const a=await c.query('SELECT a.*,s.user_id FROM applications a JOIN students s ON s.student_id=a.student_id WHERE a.application_id=$1 FOR UPDATE OF a',[req.params.id]);if(a.rows[0].status!=='PENDING')throw fail(409,'Candidature déjà traitée.');
  if(status==='ACCEPTED'){
   const n=await c.query("SELECT COUNT(*)::int AS n FROM applications WHERE offer_id=$1 AND status='ACCEPTED'",[o.rows[0].offer_id]);if(n.rows[0].n>=o.rows[0].available_positions||o.rows[0].status==='CANCELLED')throw fail(409,'Aucune place disponible.');
   if(!o.rows[0].start_date||!o.rows[0].end_date)throw fail(409,'Dates du stage à compléter.');
  }
  await c.query('UPDATE applications SET status=$1,reviewed_by=$2,reviewed_at=NOW() WHERE application_id=$3',[status,req.user.id,req.params.id]);
  if(status==='ACCEPTED')await c.query('INSERT INTO internships(application_id,title,start_date,end_date,description) SELECT $1,title,start_date,end_date,description FROM internship_offers WHERE offer_id=$2',[req.params.id,o.rows[0].offer_id]);
  await c.query("INSERT INTO notifications(user_id,title,message) VALUES($1,'Candidature traitée',$2)",[a.rows[0].user_id,status==='ACCEPTED'?'Votre candidature est acceptée.':'Votre candidature est refusée.']);
  return {id:Number(req.params.id),statut:req.body.statut};
 });res.json(result);
}));
const reportJoin=` FROM reports r JOIN internships i ON i.internship_id=r.internship_id JOIN applications a ON a.application_id=i.application_id JOIN students s ON s.student_id=a.student_id JOIN users u ON u.user_id=s.user_id`;
const reportSelect='SELECT r.report_id AS id,r.title AS nom,r.submitted_at AS date,r.feedback AS remarque,u.full_name AS etudiant,r.file_url AS file'+reportJoin;
const ownReport="(s.user_id=$1 OR EXISTS(SELECT 1 FROM supervisor_assignments sa JOIN supervisors su ON su.supervisor_id=sa.supervisor_id WHERE sa.internship_id=i.internship_id AND su.user_id=$1))";
const supervisorReport="EXISTS(SELECT 1 FROM supervisor_assignments sa JOIN supervisors su ON su.supervisor_id=sa.supervisor_id WHERE sa.internship_id=i.internship_id AND su.user_id=$1)";
const reportList=rows=>rows.map(({file,...r})=>({...r,hasFile:!!file}));
router.get('/reports/mine',requireAuth,allowRoles('etudiant'),query(async(req,res)=>res.json(reportList((await pool.query(reportSelect+' WHERE s.user_id=$1 ORDER BY r.submitted_at DESC',[req.user.id])).rows))));
router.get('/reports/supervised',requireAuth,allowRoles('encadrant'),query(async(req,res)=>res.json(reportList((await pool.query(reportSelect+' WHERE '+supervisorReport+' ORDER BY r.submitted_at DESC',[req.user.id])).rows))));
router.get('/reports/:id/file',requireAuth,allowRoles('etudiant','encadrant'),query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');const q=await pool.query(reportSelect+' WHERE '+ownReport+' AND r.report_id=$2',[req.user.id,req.params.id]);if(!q.rowCount)throw fail(404,'Rapport introuvable.');download(res,q.rows[0].file,q.rows[0].nom);
}));
router.post('/reports',requireAuth,allowRoles('etudiant'),upload.single('report'),query(async(req,res)=>{
 let name;try{name=await savePdf(req.file,10*1024*1024);
 const q=await pool.query("SELECT i.internship_id FROM internships i JOIN applications a ON a.application_id=i.application_id JOIN students s ON s.student_id=a.student_id WHERE s.user_id=$1 AND i.status<>'CANCELLED' ORDER BY i.start_date DESC,i.internship_id DESC LIMIT 2",[req.user.id]);
 if(q.rowCount!==1)throw fail(409,'Un seul stage non annulé doit être identifié pour déposer ce rapport.');
 const r=await pool.query('INSERT INTO reports(internship_id,title,file_url) VALUES($1,$2,$3) RETURNING report_id AS id',[q.rows[0].internship_id,req.file.originalname.slice(0,200),name]);res.status(201).json(r.rows[0]);
 }catch(e){await cleanFile(name);throw e;}
}));
router.patch('/reports/:id',requireAuth,allowRoles('encadrant'),query(async(req,res)=>{
 if(!id(req.params.id)||typeof req.body.remarque!=='string'||req.body.remarque.length>5000)throw fail(400,'Remarque invalide.');
 const r=await pool.query("UPDATE reports r SET feedback=$1 WHERE r.report_id=$2 AND EXISTS(SELECT 1 FROM supervisor_assignments sa JOIN supervisors su ON su.supervisor_id=sa.supervisor_id WHERE sa.internship_id=r.internship_id AND su.user_id=$3) RETURNING report_id AS id",[req.body.remarque,req.params.id,req.user.id]);if(!r.rowCount)throw fail(404,'Rapport introuvable.');res.json(r.rows[0]);
}));
const assignmentJoin=' FROM supervisor_assignments sa JOIN supervisors su ON su.supervisor_id=sa.supervisor_id JOIN internships i ON i.internship_id=sa.internship_id JOIN applications a ON a.application_id=i.application_id JOIN students s ON s.student_id=a.student_id';
router.get('/evaluations/:id',requireAuth,allowRoles('etudiant','encadrant'),query(async(req,res)=>{
 if(!id(req.params.id))throw fail(400,'Identifiant invalide.');
 if(req.user.role==='etudiant'&&Number(req.params.id)!==req.user.id)throw fail(403,'Accès interdit.');
 const q=await pool.query('SELECT e.grade::float AS grade,e.comments AS remarque,true AS validee'+assignmentJoin+' JOIN evaluations e ON e.assignment_id=sa.assignment_id WHERE s.user_id=$1 AND ($2::text=\'etudiant\' OR su.user_id=$3) ORDER BY e.evaluated_at DESC LIMIT 1',[req.params.id,req.user.role,req.user.id]);res.json(q.rows[0]||null);
}));
router.put('/evaluations/:id',requireAuth,allowRoles('encadrant'),query(async(req,res)=>{
 const {grade,remarque=''}=req.body;
 if(!id(req.params.id)||typeof grade!=='number'||!Number.isFinite(grade)||grade<0||grade>20||typeof remarque!=='string'||remarque.length>5000)throw fail(400,'Note finale invalide.');
 const r=await tx(async c=>{
  const q=await c.query('SELECT sa.assignment_id'+assignmentJoin+' WHERE s.user_id=$1 AND su.user_id=$2 ORDER BY sa.assigned_at DESC LIMIT 1 FOR UPDATE OF sa',[req.params.id,req.user.id]);
  if(!q.rowCount)throw fail(404,'Affectation introuvable.');
  const aid=q.rows[0].assignment_id;
  const prior=await c.query('SELECT evaluation_id FROM evaluations WHERE assignment_id=$1 ORDER BY evaluated_at DESC LIMIT 1',[aid]);
  if(prior.rowCount)await c.query('UPDATE evaluations SET grade=$1,comments=$2,evaluated_at=NOW() WHERE evaluation_id=$3',[grade,remarque,prior.rows[0].evaluation_id]);
  else await c.query('INSERT INTO evaluations(assignment_id,grade,comments) VALUES($1,$2,$3)',[aid,grade,remarque]);
  await c.query("INSERT INTO notifications(user_id,title,message) VALUES($1,'Évaluation disponible','Votre note finale a été publiée.')",[req.params.id]);
  return {grade,remarque,validee:true};
 });res.json(r);
}));
export default router;
