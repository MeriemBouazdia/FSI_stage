import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';

const router = Router();
const uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');
fs.mkdirSync(uploadDir,{recursive:true});
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req,file,cb) => cb(null,`${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits:{fileSize:10*1024*1024},
  fileFilter:(_req,file,cb) => {
    const types={'.pdf':'application/pdf','.doc':'application/msword','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
    const ok=types[path.extname(file.originalname).toLowerCase()]===file.mimetype;
    cb(ok ? null : Object.assign(new Error('Format accepté : PDF, DOC ou DOCX.'),{status:400}),ok);
  }
});

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizeMatricule(value) {
  return String(value || '').normalize('NFKC').replace(/\s+/g, '').toLocaleUpperCase('fr');
}

async function verifyOfficialStudent(client, student) {
  const academicYear = student.academic_year?.trim();
  const matricule = normalizeMatricule(student.student_number);
  const profileName = normalizeText(student.full_name);
  if (!academicYear) {
    return { listId: null, status: 'mismatch', details: 'L’année académique est absente du profil étudiant.' };
  }
  if (!matricule || !profileName) {
    return { listId: null, status: 'mismatch', details: 'Le matricule ou le nom du profil étudiant est incomplet.' };
  }

  const currentList = await client.query(
    `SELECT list_id FROM official_student_lists
     WHERE academic_year=$1 AND status='official' FOR SHARE`,
    [academicYear]
  );
  if (!currentList.rowCount) {
    return {
      listId: null,
      status: 'not_found',
      details: `Aucune liste officielle confirmée pour l’année académique ${academicYear}.`,
    };
  }

  const listId = currentList.rows[0].list_id;
  const matched = await client.query(
    `SELECT given_name,surname FROM official_student_list_entries
     WHERE list_id=$1 AND normalized_student_number=$2 LIMIT 1`,
    [listId, matricule]
  );
  if (matched.rowCount) {
    const officialName = normalizeText(`${matched.rows[0].given_name} ${matched.rows[0].surname}`);
    const reversedOfficialName = officialName.split(' ').reverse().join(' ');
    if (profileName === officialName || profileName === reversedOfficialName) {
      return { listId, status: 'found', details: null };
    }
    return {
      listId,
      status: 'mismatch',
      details: 'Le matricule figure dans la liste officielle, mais le nom du profil ne correspond pas.',
    };
  }

  const reversedProfileName = profileName.split(' ').reverse().join(' ');
  const matchingName = await client.query(
    `SELECT entry_id FROM official_student_list_entries
     WHERE list_id=$1 AND normalized_person_name=ANY($2::text[]) LIMIT 1`,
    [listId, [...new Set([profileName, reversedProfileName])]]
  );
  if (matchingName.rowCount) {
    return {
      listId,
      status: 'mismatch',
      details: 'Le nom du profil correspond à une entrée officielle, mais le matricule est différent.',
    };
  }
  return {
    listId,
    status: 'not_found',
    details: 'Le matricule du profil ne figure pas dans la liste officielle de cette année.',
  };
}

router.use(requireAuth);

router.get('/mine', allowRoles('etudiant'), async (req,res,next) => {
  try {
    const q=await pool.query(`SELECT d.document_id AS id,d.document_code AS code,
      d.original_filename AS "nomFichier",d.status AS statut,d.admin_comment AS commentaire,
      d.uploaded_at AS "dateDepot",d.official_check_status AS "verificationStatus",
      d.official_check_details AS "verificationDetails"
      FROM student_documents d JOIN students s ON s.student_id=d.student_id
      WHERE s.user_id=$1 ORDER BY d.uploaded_at DESC`,[req.user.id]);
    res.json(q.rows);
  } catch(e){next(e);}
});

router.post('/', allowRoles('etudiant'), upload.single('file'), async (req,res,next) => {
    let client;
    let committed = false;
    let previousStorageFilename;
    const allowed=['convention','engagement','attestation','rapport'];
    if(!req.file || !allowed.includes(req.body.code)) {
      if(req.file) await fs.promises.unlink(path.join(uploadDir,req.file.filename)).catch((error)=>console.error('Unable to remove invalid student document upload:',error));
      return res.status(400).json({message:'Document ou type invalide.'});
    }
    try {
      const handle=await fs.promises.open(path.join(uploadDir,req.file.filename),'r');
      let buffer;
      try {buffer=Buffer.alloc(8);await handle.read(buffer,0,8,0);} finally {await handle.close();}
      const ext=path.extname(req.file.filename);
      if((ext==='.pdf'&&buffer.subarray(0,5).toString()!=='%PDF-')||(ext==='.docx'&&buffer.subarray(0,2).toString()!=='PK')||(ext==='.doc'&&buffer.toString('hex')!=='d0cf11e0a1b11ae1'))throw Object.assign(new Error('Contenu du fichier invalide.'),{status:400});
      client=await pool.connect();
      await client.query('BEGIN');
      const student=await client.query(`SELECT s.student_id,s.student_number,s.academic_year,u.full_name
        FROM students s JOIN users u ON u.user_id=s.user_id WHERE s.user_id=$1
        FOR SHARE OF s,u`,[req.user.id]);
      if(!student.rowCount) {
        await client?.query('ROLLBACK');
        await fs.promises.unlink(path.join(uploadDir,req.file.filename)).catch((error)=>console.error('Unable to remove student upload without a profile:',error));
        return res.status(404).json({message:'Profil étudiant introuvable.'});
      }

      const studentRecord=student.rows[0];
      const previous=await client.query(`SELECT storage_filename FROM student_documents
        WHERE student_id=$1 AND document_code=$2 FOR UPDATE`,[studentRecord.student_id,req.body.code]);
      previousStorageFilename=previous.rows[0]?.storage_filename;
      const verification=await verifyOfficialStudent(client,studentRecord);
      const saved=await client.query(`INSERT INTO student_documents
        (student_id,document_code,original_filename,storage_filename,mime_type,file_size,status)
        VALUES($1,$2,$3,$4,$5,$6,'en_attente')
        ON CONFLICT(student_id,document_code) DO UPDATE SET
          original_filename=EXCLUDED.original_filename,storage_filename=EXCLUDED.storage_filename,
          mime_type=EXCLUDED.mime_type,file_size=EXCLUDED.file_size,status='en_attente',
          admin_comment=NULL,reviewed_by=NULL,reviewed_at=NULL,uploaded_at=NOW(),updated_at=NOW()
        RETURNING document_id AS id`,
        [studentRecord.student_id,req.body.code,req.file.originalname,req.file.filename,req.file.mimetype,req.file.size]);
      const documentId=saved.rows[0].id;
      const result=await client.query(`UPDATE student_documents SET
        official_student_list_id=$1,official_check_status=$2,official_check_details=$3,official_checked_at=NOW()
        WHERE document_id=$4
        RETURNING document_id AS id,document_code AS code,original_filename AS "nomFichier",
          status AS statut,uploaded_at AS "dateDepot",
          official_check_status AS "verificationStatus",official_check_details AS "verificationDetails"`,
        [verification.listId,verification.status,verification.details,documentId]);
      if(verification.status==='not_found'||verification.status==='mismatch') {
        await client.query(`INSERT INTO official_student_verification_alerts
          (student_document_id,official_student_list_id,verification_status,details)
          VALUES($1,$2,$3,$4)`,
          [documentId,verification.listId,verification.status,verification.details]);
      }
      await client.query('COMMIT');
      committed=true;
      if(previousStorageFilename&&path.basename(previousStorageFilename)===previousStorageFilename&&previousStorageFilename!==req.file.filename) {
        await fs.promises.unlink(path.join(uploadDir,previousStorageFilename))
          .catch((error)=>{if(error.code!=='ENOENT')console.error('Unable to remove replaced student document:',error);});
      }
      res.status(201).json(result.rows[0]);
    } catch(e){
      if(client&&!committed) await client?.query('ROLLBACK').catch((error)=>console.error('Unable to roll back student document upload:',error));
      if(!committed&&req.file) await fs.promises.unlink(path.join(uploadDir,req.file.filename))
        .catch((error)=>{if(error.code!=='ENOENT')console.error('Unable to remove failed student document upload:',error);});
      next(e);
    } finally {
      client?.release();
    }
});

router.get('/', allowRoles('admin'), async (_req,res,next) => {
  try {
    const q=await pool.query(`SELECT d.document_id AS id,s.user_id AS "etudiantId",
      u.full_name AS etudiant,u.email AS "etudiantEmail",s.study_level AS niveau,
      s.student_number AS matricule,d.document_code AS code,
      d.original_filename AS "nomFichier",d.status AS statut,
      d.admin_comment AS commentaire,d.uploaded_at AS "dateDepot",
      d.official_check_status AS "verificationStatus",
      d.official_check_details AS "verificationDetails"
      FROM student_documents d JOIN students s ON s.student_id=d.student_id
      JOIN users u ON u.user_id=s.user_id ORDER BY d.uploaded_at DESC`);
    res.json(q.rows);
  } catch(e){next(e);}
});

router.get('/:id/file', async (req,res,next) => {
  try {
    const q=await pool.query(`SELECT d.student_id,d.original_filename,d.storage_filename,
      s.user_id AS student_user_id FROM student_documents d
      JOIN students s ON s.student_id=d.student_id WHERE d.document_id=$1`,[req.params.id]);
    const d=q.rows[0];
    if(!d) return res.status(404).json({message:'Document introuvable.'});
    if(req.user.role !== 'admin' && Number(d.student_user_id) !== Number(req.user.id)) {
      return res.status(403).json({message:'Accès interdit.'});
    }
    if(!d.storage_filename||path.basename(d.storage_filename)!==d.storage_filename)return res.status(404).json({message:'Document introuvable.'});
    res.download(path.join(uploadDir,d.storage_filename),d.original_filename);
  } catch(e){next(e);}
});

router.patch('/:id/review', allowRoles('admin'), async (req,res,next) => {
  try {
    const {statut,commentaire=''}=req.body;
    if(!['acceptee','refusee'].includes(statut)) return res.status(400).json({message:'Statut invalide.'});
    const q=await pool.query(`UPDATE student_documents SET status=$1,admin_comment=$2,
      reviewed_by=$3,reviewed_at=NOW(),updated_at=NOW() WHERE document_id=$4
      RETURNING document_id AS id,status AS statut,admin_comment AS commentaire`,
      [statut,commentaire,req.user.id,req.params.id]);
    if(!q.rowCount) return res.status(404).json({message:'Document introuvable.'});
    res.json(q.rows[0]);
  } catch(e){next(e);}
});

export default router;
