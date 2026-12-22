import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import {readSheet} from 'read-excel-file/node';
import {parse as parseCsv} from 'csv-parse/sync';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';

const router = Router();
const maxFileSize = 5 * 1024 * 1024;
const maxRows = 25000;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileSize, files: 1 },
});

router.use(requireAuth, allowRoles('admin'));

function validId(id) {
  return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;
}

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

function columnName(value) {
  return normalizeText(String(value ?? '').replace(/^\uFEFF/, ''));
}

const COLUMN_ALIASES = {
  studentNumber: new Set(['matricule', 'matricule etudiant', 'numero matricule', 'numero inscription', 'numero etudiant', 'student number', 'registration number']),
  givenName: new Set(['prenom', 'first name', 'given name', 'name']),
  surname: new Set(['nom', 'nom de famille', 'surname', 'last name', 'family name']),
};

export async function parseOfficialList(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  if (!['.xlsx', '.csv'].includes(extension)) {
    return { error: 'Formats acceptés : Excel .xlsx ou CSV.' };
  }
  if (extension === '.xlsx' && file.buffer.subarray(0, 2).toString('ascii') !== 'PK') {
    return { error: 'Le fichier .xlsx est invalide.' };
  }
  if (extension === '.csv' && file.buffer.includes(0)) {
    return { error: 'Le fichier CSV contient des données invalides.' };
  }

  let rows;
  try {
    if(extension==='.csv'){
      const source=file.buffer.toString('utf8');
      const first=source.split(/\r?\n/)[0];
      const delimiter=first.includes(';')&&!first.includes(',')?';':',';
      rows=parseCsv(source,{bom:true,delimiter,relax_column_count:true,max_record_size:20000});
    }else{
      rows=await readSheet(file.buffer);
      rows=rows.map(row=>row.map(cell=>cell==null?'':String(cell)));
      if(rows.length>maxRows+1)return {error:'La feuille dépasse les limites autorisées.'};
    }
    if(rows.some(row=>row.length>100))return {error:'Trop de colonnes.'};
  } catch {
    return {error:'Impossible de lire le fichier. Vérifiez le format et réessayez.'};
  }
  if (rows.length < 2) return { error: 'La feuille doit contenir une ligne d’en-têtes et au moins un étudiant.' };
  if (rows.length - 1 > maxRows) return { error: `La liste ne peut pas dépasser ${maxRows} lignes.` };

  const header = rows[0].map(columnName);
  const columns = {};
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    const matches = header.flatMap((name, index) => aliases.has(name) ? [index] : []);
    if (matches.length !== 1) {
      return { error: matches.length ? 'Plusieurs colonnes correspondent au même champ.' : 'Colonnes requises : Matricule, Prénom/Name et Nom/Surname.' };
    }
    columns[field] = matches[0];
  }

  const entries = [];
  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row.some((cell) => String(cell ?? '').trim())) continue;
    const raw = {
      studentNumber: String(row[columns.studentNumber] ?? '').trim(),
      givenName: String(row[columns.givenName] ?? '').trim(),
      surname: String(row[columns.surname] ?? '').trim(),
    };
    const issues = [];
    if (!raw.studentNumber) issues.push('Matricule manquant.');
    if (!raw.givenName) issues.push('Prénom manquant.');
    if (!raw.surname) issues.push('Nom manquant.');
    if (raw.studentNumber.length > 80) issues.push('Matricule trop long (80 caractères maximum).');
    if (raw.givenName.length > 160) issues.push('Prénom trop long (160 caractères maximum).');
    if (raw.surname.length > 160) issues.push('Nom trop long (160 caractères maximum).');
    entries.push({
      rowNumber: index + 1,
      studentNumber: raw.studentNumber.slice(0, 80) || null,
      normalizedStudentNumber: normalizeMatricule(raw.studentNumber) || null,
      givenName: raw.givenName.slice(0, 160) || null,
      surname: raw.surname.slice(0, 160) || null,
      normalizedPersonName: normalizeText(`${raw.givenName} ${raw.surname}`).slice(0, 340) || null,
      issues,
    });
  }
  if (!entries.length) return { error: 'La feuille ne contient aucune ligne étudiant.' };

  const byMatricule = new Map();
  for (const entry of entries) {
    if (!entry.normalizedStudentNumber) continue;
    const group = byMatricule.get(entry.normalizedStudentNumber) || [];
    group.push(entry);
    byMatricule.set(entry.normalizedStudentNumber, group);
  }
  for (const group of byMatricule.values()) {
    if (group.length < 2) continue;
    const names = new Set(group.map((entry) => entry.normalizedPersonName).filter(Boolean));
    for (const entry of group) {
      entry.issues.push('Matricule en doublon.');
      if (names.size > 1) entry.issues.push('Informations de nom différentes pour ce matricule.');
    }
  }
  return { entries };
}

function sourceFilename(filename) {
  const basename = path.basename(filename).replace(/[^\p{L}\p{N}._-]+/gu, '_');
  return basename.slice(0, 255) || 'liste-etudiants';
}

function receiveImport(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({
        message: tooLarge ? 'Le fichier ne doit pas dépasser 5 Mo.' : 'La requête de fichier est invalide.',
      });
    }
    return next(error);
  });
}

function listSummary(result) {
  return {
    id: result.list_id,
    academicYear: result.academic_year,
    sourceFilename: result.source_filename,
    status: result.status,
    createdAt: result.created_at,
    confirmedAt: result.confirmed_at,
    totalRows: Number(result.total_rows ?? result.totalRows ?? 0),
    invalidRows: Number(result.invalid_rows ?? result.invalidRows ?? 0),
  };
}

router.get('/alerts', async (req, res, next) => {
  try {
    const status = req.query.status || 'open';
    if (!['open', 'reviewed', 'all'].includes(status)) {
      return res.status(400).json({ message: 'Filtre d’alerte invalide.' });
    }
    const result = await pool.query(
      `SELECT a.alert_id AS id,a.student_document_id AS "studentDocumentId",
        a.official_student_list_id AS "officialListId",a.verification_status AS "verificationStatus",
        a.details,a.status,a.created_at AS "createdAt",a.reviewed_at AS "reviewedAt",
        a.review_note AS "reviewNote",sd.original_filename AS "fileName",
        sd.document_code AS "documentCode",sd.uploaded_at AS "uploadedAt",
        s.student_number AS matricule,s.academic_year AS "academicYear",
        u.full_name AS "studentName",u.user_id AS "studentUserId"
       FROM official_student_verification_alerts a
       JOIN student_documents sd ON sd.document_id=a.student_document_id
       JOIN students s ON s.student_id=sd.student_id
       JOIN users u ON u.user_id=s.user_id
       ${status === 'all' ? '' : 'WHERE a.status=$1'}
       ORDER BY a.created_at DESC LIMIT 500`,
      status === 'all' ? [] : [status]
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.patch('/alerts/:id/review', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant d’alerte invalide.' });
  const reviewNote = typeof req.body.reviewNote === 'string' ? req.body.reviewNote.trim() : '';
  if (reviewNote.length > 1000) return res.status(400).json({ message: 'La note ne peut pas dépasser 1 000 caractères.' });
  try {
    const result = await pool.query(
      `UPDATE official_student_verification_alerts SET status='reviewed',
        reviewed_by=$1,reviewed_at=NOW(),review_note=$2
       WHERE alert_id=$3 AND status='open'
       RETURNING alert_id AS id,status,reviewed_at AS "reviewedAt",review_note AS "reviewNote"`,
      [req.user.id, reviewNote || null, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: 'Alerte ouverte introuvable.' });
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT l.list_id,l.academic_year,l.source_filename,l.status,l.created_at,l.confirmed_at,
        COUNT(e.entry_id)::int AS total_rows,
        COUNT(e.entry_id) FILTER (WHERE jsonb_array_length(e.validation_issues)>0)::int AS invalid_rows
       FROM official_student_lists l
       LEFT JOIN official_student_list_entries e ON e.list_id=l.list_id
       GROUP BY l.list_id ORDER BY l.academic_year DESC,l.created_at DESC`
    );
    res.json(result.rows.map(listSummary));
  } catch (error) {
    next(error);
  }
});

router.post('/import', receiveImport, async (req, res, next) => {
  const academicYear = typeof req.body.academicYear === 'string' ? req.body.academicYear.trim() : '';
  if (!academicYear || academicYear.length > 20) {
    return res.status(400).json({ message: 'L’année académique est obligatoire (20 caractères maximum).' });
  }
  if (!req.file) return res.status(400).json({ message: 'Sélectionnez un fichier Excel .xlsx ou CSV.' });
  const parsed = await parseOfficialList(req.file);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    const created = await client.query(
      `INSERT INTO official_student_lists(academic_year,source_filename,imported_by)
       VALUES($1,$2,$3) RETURNING list_id,academic_year,source_filename,status,created_at,confirmed_at`,
      [academicYear, sourceFilename(req.file.originalname), req.user.id]
    );
    const listId = created.rows[0].list_id;
    const batchSize = 500;
    for (let offset = 0; offset < parsed.entries.length; offset += batchSize) {
      const batch = parsed.entries.slice(offset, offset + batchSize);
      const values = [];
      const tuples = batch.map((entry, index) => {
        const base = index * 8;
        values.push(listId, entry.rowNumber, entry.studentNumber, entry.normalizedStudentNumber,
          entry.givenName, entry.surname, entry.normalizedPersonName, JSON.stringify(entry.issues));
        return `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7},$${base + 8}::jsonb)`;
      });
      await client.query(
        `INSERT INTO official_student_list_entries
          (list_id,row_number,student_number,normalized_student_number,given_name,surname,normalized_person_name,validation_issues)
         VALUES ${tuples.join(',')}`,
        values
      );
    }
    await client.query('COMMIT');
    const summary = parsed.entries.reduce((result, entry) => {
      result.totalRows += 1;
      if (entry.issues.length) result.invalidRows += 1;
      return result;
    }, { totalRows: 0, invalidRows: 0 });
    res.status(201).json({
      ...listSummary({ ...created.rows[0], ...summary }),
      entries: parsed.entries,
    });
  } catch (error) {
    await client?.query('ROLLBACK').catch(()=>{});
    next(error);
  } finally {
    client?.release();
  }
});

router.get('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant de liste invalide.' });
  try {
    const list = await pool.query(
      `SELECT l.list_id,l.academic_year,l.source_filename,l.status,l.created_at,l.confirmed_at,
        COUNT(e.entry_id)::int AS total_rows,
        COUNT(e.entry_id) FILTER (WHERE jsonb_array_length(e.validation_issues)>0)::int AS invalid_rows
       FROM official_student_lists l LEFT JOIN official_student_list_entries e ON e.list_id=l.list_id
       WHERE l.list_id=$1 GROUP BY l.list_id`,
      [req.params.id]
    );
    if (!list.rowCount) return res.status(404).json({ message: 'Liste officielle introuvable.' });
    const entries = await pool.query(
      `SELECT entry_id AS id,row_number AS "rowNumber",student_number AS matricule,
        given_name AS "givenName",surname,validation_issues AS issues
       FROM official_student_list_entries WHERE list_id=$1 ORDER BY row_number`,
      [req.params.id]
    );
    res.json({ ...listSummary(list.rows[0]), entries: entries.rows });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/confirm', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant de liste invalide.' });
  let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    const list = await client.query(
      `SELECT list_id,academic_year,status FROM official_student_lists WHERE list_id=$1 FOR UPDATE`,
      [req.params.id]
    );
    if (!list.rowCount) {
      await client?.query('ROLLBACK').catch(()=>{});
      return res.status(404).json({ message: 'Liste officielle introuvable.' });
    }
    if (list.rows[0].status !== 'draft') {
      await client?.query('ROLLBACK').catch(()=>{});
      return res.status(409).json({ message: 'Seule une liste en prévisualisation peut être confirmée.' });
    }
    const quality = await client.query(
      `SELECT COUNT(*)::int AS total_rows,
        COUNT(*) FILTER (WHERE jsonb_array_length(validation_issues)>0)::int AS invalid_rows
       FROM official_student_list_entries WHERE list_id=$1`,
      [req.params.id]
    );
    if (!quality.rows[0].total_rows || quality.rows[0].invalid_rows) {
      await client?.query('ROLLBACK').catch(()=>{});
      return res.status(409).json({
        message: 'Corrigez les lignes manquantes, dupliquées ou incohérentes avant de confirmer.',
        totalRows: quality.rows[0].total_rows,
        invalidRows: quality.rows[0].invalid_rows,
      });
    }
    await client.query(
      `UPDATE official_student_lists SET status='superseded'
       WHERE academic_year=$1 AND status='official'`,
      [list.rows[0].academic_year]
    );
    const confirmed = await client.query(
      `UPDATE official_student_lists SET status='official',confirmed_by=$1,confirmed_at=NOW()
       WHERE list_id=$2 AND status='draft'
       RETURNING list_id AS id,academic_year AS "academicYear",status,confirmed_at AS "confirmedAt"`,
      [req.user.id, req.params.id]
    );
    await client.query('COMMIT');
    res.json(confirmed.rows[0]);
  } catch (error) {
    await client?.query('ROLLBACK').catch(()=>{});
    if (error.code === '23505') {
      return res.status(409).json({ message: 'Une liste vient d’être confirmée pour cette année. Actualisez l’historique.' });
    }
    next(error);
  } finally {
    client?.release();
  }
});

router.delete('/:id', async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant de liste invalide.' });
  try {
    const deleted = await pool.query(
      `DELETE FROM official_student_lists WHERE list_id=$1 AND status='draft'
       RETURNING list_id`,
      [req.params.id]
    );
    if (!deleted.rowCount) return res.status(409).json({ message: 'Seules les prévisualisations non confirmées peuvent être supprimées.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
