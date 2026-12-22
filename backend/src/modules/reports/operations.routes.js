import { Router } from 'express';
import writeExcelFile from 'write-excel-file/node';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';

const router = Router();
router.use(requireAuth);

async function trackingRowQuery(extra = '', params = []) {
  return pool.query(`SELECT d.id,d.academic_year,d.withdrawn_at,d.returned_at,d.signature_status,
    COALESCE(d.status,s.status) AS status,s.status AS sheet_status,s.id AS sheet_id,
    s.document_number,s.document_type,u.full_name AS student_name,u.user_id AS student_user_id,
    u.email AS student_email,st.student_number AS matricule,
    sp.full_name AS distributed_by_name
    FROM document_sheets s
    LEFT JOIN document_distributions d ON d.document_sheet_id=s.id
    LEFT JOIN students st ON st.student_id=d.student_id
    LEFT JOIN users u ON u.user_id=st.user_id
    LEFT JOIN users sp ON sp.user_id=d.distributed_by
    ${extra} ORDER BY d.withdrawn_at DESC NULLS LAST,s.document_number`, params);
}

router.get('/dashboard', allowRoles('admin'), async (_req,res,next)=>{
  try {
    const q=await pool.query(`SELECT
      (SELECT COUNT(*) FROM users WHERE role='STUDENT') AS students,
      (SELECT COUNT(*) FROM users WHERE role='SUPERVISOR') AS supervisors,
      (SELECT COUNT(*) FROM users WHERE role='ADMIN') AS admins,
      (SELECT COUNT(*) FROM student_documents) AS documents,
      (SELECT COUNT(*) FROM document_distributions) AS distributed,
      (SELECT COUNT(*) FROM document_distributions WHERE status='returned') AS returned,
      (SELECT COUNT(*) FROM document_distributions WHERE status='distributed') AS held,
      (SELECT COUNT(*) FROM document_sheets WHERE status='available') AS available,
      (SELECT COUNT(*) FROM transmissions WHERE status IN ('sent','pending')) AS pending_requests,
      (SELECT COUNT(*) FROM applications WHERE status='PENDING') AS pending_applications`);
    const activities=await pool.query(`(SELECT 'document' AS type,d.withdrawn_at AS date,'Retrait de document' AS title, u.full_name AS detail
      FROM document_distributions d JOIN students s ON s.student_id=d.student_id JOIN users u ON u.user_id=s.user_id
      ORDER BY d.withdrawn_at DESC LIMIT 5)
      UNION ALL
      (SELECT 'document-return',d.returned_at,'Retour de document',u.full_name
       FROM document_distributions d JOIN students s ON s.student_id=d.student_id JOIN users u ON u.user_id=s.user_id
       WHERE d.returned_at IS NOT NULL ORDER BY d.returned_at DESC LIMIT 5)
      ORDER BY date DESC LIMIT 10`);
    res.json({...q.rows[0], recentActivities:activities.rows});
  }catch(e){next(e);}
});

router.get('/', allowRoles('admin'), async (_req,res,next)=>{
  try {
    const [roles,domains,states]=await Promise.all([pool.query(`SELECT role,COUNT(*)::int AS value FROM users GROUP BY role`),pool.query(`SELECT COALESCE(domain,'Non renseigné') AS label,COUNT(*)::int AS value FROM internship_offers GROUP BY domain`),pool.query(`SELECT status::text AS label,COUNT(*)::int AS value FROM applications GROUP BY status`)]);
    res.json({
      parDomaine:domains.rows,
      parStatut:states.rows,
      parRole:roles.rows.map(r=>({label:r.role,value:r.value})),
    });
  }catch(e){next(e);}
});

router.get('/sheets', allowRoles('admin'), async (req,res,next)=>{
  try {
    const params=[]; const conditions=[];
    const add=(value, expression)=>{params.push(value);conditions.push(expression(params.length));};
    if(req.query.status) add(req.query.status,index=>`COALESCE(d.status,s.status)=$${index}`);
    if(req.query.academicYear) add(req.query.academicYear,index=>`d.academic_year=$${index}`);
    if(req.query.studentId) add(req.query.studentId,index=>`u.user_id=$${index}`);
    const search=(req.query.search||'').trim();
    if(search) add(`%${search}%`,index=>`(s.document_number ILIKE $${index}
      OR s.document_type ILIKE $${index} OR u.full_name ILIKE $${index}
      OR st.student_number ILIKE $${index} OR d.academic_year ILIKE $${index})`);
    const where=conditions.length?`WHERE ${conditions.join(' AND ')}`:'';
    const q=await trackingRowQuery(where,params);
    res.json(q.rows);
  }catch(e){next(e);}
});

router.post('/sheets', allowRoles('admin'), async (req,res,next)=>{
  try {
    const {documentNumber,documentType='stage'}=req.body;
    if(typeof documentNumber!=='string' || !documentNumber.trim()) return res.status(400).json({message:'Le numéro unique du document est requis.'});
    if(typeof documentType!=='string' || !documentType.trim()) return res.status(400).json({message:'Le type de document est requis.'});
    const q=await pool.query(`INSERT INTO document_sheets(document_number,document_type) VALUES($1,$2)
      RETURNING id,document_number,document_type,status`,[documentNumber.trim(),documentType.trim()]);
    res.status(201).json(q.rows[0]);
  }catch(e){if(e.code==='23505')return res.status(409).json({message:'Ce numéro de document existe déjà.'});next(e);}
});

router.get('/available-sheets', allowRoles('admin'), async (_req,res,next)=>{
  try {
    const q=await pool.query(`SELECT id,document_number,document_type FROM document_sheets
      WHERE status='available'
        AND NOT EXISTS (SELECT 1 FROM document_distributions d WHERE d.document_sheet_id=document_sheets.id)
      ORDER BY document_number`);
    res.json(q.rows);
  }catch(e){next(e);}
});

router.post('/distribute', allowRoles('admin'), async (req,res,next)=>{
  const {studentId,sheetId,signatureData}=req.body;
  if(!Number.isSafeInteger(Number(studentId)) || Number(studentId)<=0 ||
    !Number.isSafeInteger(Number(sheetId)) || Number(sheetId)<=0) {
    return res.status(400).json({message:'Sélectionnez un étudiant et un numéro valides.'});
  }
  if(typeof signatureData!=='string' || !/^data:image\/png;base64,/i.test(signatureData)) return res.status(400).json({message:'Une signature électronique valide est requise.'});
  let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    const sheet=await client.query(`SELECT id,status FROM document_sheets WHERE id=$1 FOR UPDATE`,[sheetId]);
    if(!sheet.rowCount) throw Object.assign(new Error('Fiche documentaire introuvable.'),{status:404});
    if(sheet.rows[0].status!=='available') throw Object.assign(new Error('Cette fiche est déjà réservée ou définitivement clôturée.'),{status:409});
    const student=await client.query(`SELECT s.student_id,s.academic_year,u.full_name,s.student_number
      FROM students s JOIN users u ON u.user_id=s.user_id
      WHERE u.user_id=$1 AND u.role='STUDENT' AND u.is_active=TRUE
      FOR UPDATE OF s`,[studentId]);
    if(!student.rowCount) throw Object.assign(new Error('Étudiant introuvable ou désactivé.'),{status:404});
    const academicYear=student.rows[0].academic_year?.trim();
    if(!academicYear) throw Object.assign(new Error('L’année académique de l’étudiant doit être renseignée avant l’attribution.'),{status:400});
    const existing=await client.query(`SELECT id FROM document_distributions
      WHERE student_id=$1 AND academic_year=$2 FOR UPDATE`,[student.rows[0].student_id,academicYear]);
    if(existing.rowCount) throw Object.assign(new Error('Cet étudiant a déjà reçu un numéro spécial pour cette année académique.'),{status:409});
    const dist=await client.query(`INSERT INTO document_distributions
      (document_sheet_id,student_id,distributed_by,academic_year,signature_data,signature_status,signed_at)
      VALUES($1,$2,$3,$4,$5,'signed',NOW()) RETURNING *`,
      [sheetId,student.rows[0].student_id,req.user.id,academicYear,signatureData]);
    await client.query(`UPDATE document_sheets SET status='distributed',updated_at=NOW() WHERE id=$1`,[sheetId]);
    await client.query(`INSERT INTO document_tracking(distribution_id,event_type,actor_id,details)
      VALUES($1,'distributed',$2,$3),($1,'signed',$2,$4)`,
      [dist.rows[0].id,req.user.id,`Remise à ${student.rows[0].full_name}`,`Signature enregistrée pour ${student.rows[0].student_number}`]);
    await client.query(`INSERT INTO notifications(user_id,title,message) VALUES($1,'Document retiré',$2)`,
      [studentId,'Votre retrait de document a été enregistré. Conservez votre fiche et transmettez-la après usage.']);
    await client.query('COMMIT');
    res.status(201).json(dist.rows[0]);
  }catch(e){
    await client?.query('ROLLBACK');
    if(e.code==='23505') return res.status(409).json({message:'Ce numéro est déjà attribué ou cet étudiant a déjà reçu son numéro pour cette année académique.'});
    next(e);
  }finally{client?.release();}
});

router.post('/return/:distributionId', allowRoles('admin'), async (req,res,next)=>{
  if(!/^[1-9]\d*$/.test(req.params.distributionId)) return res.status(400).json({message:'Identifiant de distribution invalide.'});
  const {returnedAt}=req.body;
  if(typeof returnedAt!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(returnedAt) ||
    Number.isNaN(Date.parse(`${returnedAt}T00:00:00Z`)) ||
    new Date(`${returnedAt}T00:00:00Z`).toISOString().slice(0,10)!==returnedAt) {
    return res.status(400).json({message:'Saisissez une date réelle de retour au format AAAA-MM-JJ.'});
  }
  let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    const dist=await client.query(`SELECT d.id,d.status
      FROM document_distributions d WHERE d.id=$1 FOR UPDATE`,[req.params.distributionId]);
    if(!dist.rowCount) throw Object.assign(new Error('Distribution introuvable.'),{status:404});
    if(dist.rows[0].status==='returned') throw Object.assign(new Error('Ce document a déjà été retourné.'),{status:409});
    await client.query(`UPDATE document_distributions SET returned_at=($2::date::timestamp AT TIME ZONE 'UTC'),status='returned' WHERE id=$1`,
      [req.params.distributionId,returnedAt]);
    await client.query(`INSERT INTO document_tracking(distribution_id,event_type,actor_id)
      VALUES($1,'returned',$2)`,[req.params.distributionId,req.user.id]);
    await client.query('COMMIT');
    res.json({message:'Document marqué comme retourné.',distributionId:req.params.distributionId});
  }catch(e){await client?.query('ROLLBACK');next(e);}finally{client?.release();}
});

router.get('/tracking', allowRoles('admin','etudiant'), async (req,res,next)=>{
  try {
    const params=[]; const conditions=[];
    const add=(value, expression)=>{params.push(value);conditions.push(expression(params.length));};
    if(req.user.role==='etudiant') add(req.user.id,index=>`u.user_id=$${index}`);
    if(req.query.status) add(req.query.status,index=>`COALESCE(d.status,s.status)=$${index}`);
    if(req.query.academicYear) add(req.query.academicYear,index=>`d.academic_year=$${index}`);
    const search=(req.query.search||'').trim();
    if(search) add(`%${search}%`,index=>`(s.document_number ILIKE $${index}
      OR u.full_name ILIKE $${index} OR st.student_number ILIKE $${index}
      OR d.academic_year ILIKE $${index})`);
    const where=conditions.length?`WHERE ${conditions.join(' AND ')}`:'';
    const q=await trackingRowQuery(where,params);
    res.json(q.rows);
  }catch(e){next(e);}
});

router.get('/tracking/export', allowRoles('admin'), async (_req,res,next)=>{
  try {
    const q=await trackingRowQuery();
    const rows=q.rows.map(r=>({
      'Numéro du document':r.document_number,
      'Nom':r.student_name?.split(' ').slice(0,-1).join(' ') || r.student_name || '',
      'Prénom':r.student_name?.split(' ').slice(-1).join(' ') || '',
      'Matricule':r.matricule || '',
      'Année académique':r.academic_year || '',
      'Date retrait':r.withdrawn_at ? new Date(r.withdrawn_at).toLocaleDateString('fr-FR') : '',
      'Heure retrait':r.withdrawn_at ? new Date(r.withdrawn_at).toLocaleTimeString('fr-FR') : '',
      'Statut signature':r.signature_status==='signed'?'Signé':'Non signé',
      'Date retour':r.returned_at ? new Date(r.returned_at).toLocaleDateString('fr-FR') : '',
      'Heure retour':r.returned_at ? new Date(r.returned_at).toLocaleTimeString('fr-FR') : '',
      'Statut document':r.status==='returned'?'Retourné':r.status==='distributed'?'Distribué':'Disponible'
    }));
    const headers=Object.keys(rows[0]||{'Numéro du document':'','Nom':'','Prénom':'','Matricule':'','Année académique':'','Date retrait':'','Heure retrait':'','Statut signature':'','Date retour':'','Heure retour':'','Statut document':''});
    const cells=[headers,...rows.map(row=>headers.map(h=>String(row[h]??'')))];
    const buffer=await writeExcelFile(cells).toBuffer();
    res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition','attachment; filename="suivi_documents.xlsx"');
    res.send(buffer);
  }catch(e){next(e);}
});

export default router;
