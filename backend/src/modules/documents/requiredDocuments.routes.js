import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';

const router = Router();
const templateDir = path.resolve(process.env.UPLOAD_DIR || './uploads', 'required-documents');
const maxFileSize = 10 * 1024 * 1024;
fs.mkdirSync(templateDir, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileSize, files: 1 },
});

router.use(requireAuth);

function validId(id) {
  return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;
}

function readDocumentFields(body) {
  const { documentName, description = '', category, isRequired, isActive } = body;
  if (typeof documentName !== 'string' || !documentName.trim() || documentName.trim().length > 180) {
    return { error: 'Le nom du document est obligatoire (180 caractères maximum).' };
  }
  if (typeof description !== 'string' || description.length > 5000) {
    return { error: 'La description ne peut pas dépasser 5 000 caractères.' };
  }
  if (typeof category !== 'string' || !category.trim() || category.trim().length > 120) {
    return { error: 'La catégorie est obligatoire (120 caractères maximum).' };
  }
  if (!['true', 'false'].includes(isRequired) || !['true', 'false'].includes(isActive)) {
    return { error: 'Les valeurs obligatoire et actif sont invalides.' };
  }
  return {
    values: {
      documentName: documentName.trim(),
      description: description.trim(),
      category: category.trim(),
      isRequired: isRequired === 'true',
      isActive: isActive === 'true',
    },
  };
}

function validPdf(file) {
  if (!file || path.extname(file.originalname).toLowerCase() !== '.pdf' ||
    file.mimetype !== 'application/pdf' ||
    file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') return false;
  return file.buffer.subarray(-1024).toString('latin1').includes('%%EOF');
}

function receivePdf(req, res, next) {
  upload.single('file')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({
        message: tooLarge ? 'Le fichier PDF ne doit pas dépasser 10 Mo.' : 'La requête de fichier est invalide.',
      });
    }
    return next(error);
  });
}

async function savePdf(file) {
  const filename = `${crypto.randomUUID()}.pdf`;
  await fs.promises.writeFile(path.join(templateDir, filename), file.buffer, { flag: 'wx' });
  return filename;
}

async function removePdf(filename) {
  if (!filename || !/^[0-9a-f-]{36}\.pdf$/i.test(filename)) return;
  try {
    await fs.promises.unlink(path.join(templateDir, filename));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

router.get('/', allowRoles('admin', 'etudiant'), async (req, res, next) => {
  try {
    const activeOnly = req.user.role === 'etudiant';
    const result = await pool.query(
      `SELECT document_id AS id,document_name AS "documentName",description,
        is_required AS "isRequired",category,is_active AS "isActive",
        created_at AS "createdAt",updated_at AS "updatedAt",TRUE AS "hasTemplate"
       FROM admin_required_documents
       ${activeOnly ? 'WHERE is_active=TRUE' : ''}
       ORDER BY created_at DESC,document_id DESC`
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.get('/:id/file', allowRoles('admin', 'etudiant'), async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant de document invalide.' });
  try {
    const result = await pool.query(
      `SELECT document_name,storage_filename,is_active FROM admin_required_documents WHERE document_id=$1`,
      [req.params.id]
    );
    const doc = result.rows[0];
    if (!doc || (req.user.role === 'etudiant' && !doc.is_active)) {
      return res.status(404).json({ message: 'Modèle introuvable.' });
    }
    if (!/^[0-9a-f-]{36}\.pdf$/i.test(doc.storage_filename)) {
      return res.status(404).json({ message: 'Modèle introuvable.' });
    }
    let file;
    try {
      file = await fs.promises.readFile(path.join(templateDir, doc.storage_filename));
    } catch (error) {
      if (error.code === 'ENOENT') return res.status(404).json({ message: 'Modèle introuvable.' });
      throw error;
    }
    const fallbackName = `${doc.document_name.replace(/[^\w.-]+/g, '_')}.pdf`;
    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': file.length,
      'Content-Disposition': `${disposition}; filename="${fallbackName}"; filename*=UTF-8''${encodeURIComponent(`${doc.document_name}.pdf`)}`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
    res.send(file);
  } catch (error) {
    next(error);
  }
});

router.post('/', allowRoles('admin'), receivePdf, async (req, res, next) => {
  const parsed = readDocumentFields(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });
  if (!validPdf(req.file)) return res.status(400).json({ message: 'Un fichier PDF valide est obligatoire.' });

  let filename;
  try {
    filename = await savePdf(req.file);
    const { documentName, description, category, isRequired, isActive } = parsed.values;
    const result = await pool.query(
      `INSERT INTO admin_required_documents
        (document_name,description,storage_filename,is_required,category,is_active)
       VALUES($1,$2,$3,$4,$5,$6)
       RETURNING document_id AS id,document_name AS "documentName",description,
        is_required AS "isRequired",category,is_active AS "isActive",
        created_at AS "createdAt",updated_at AS "updatedAt",TRUE AS "hasTemplate"`,
      [documentName, description, filename, isRequired, category, isActive]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (filename) await removePdf(filename).catch((cleanupError) => console.error('Unable to remove unused required-document PDF:', cleanupError));
    next(error);
  }
});

router.put('/:id', allowRoles('admin'), receivePdf, async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant de document invalide.' });
  const parsed = readDocumentFields(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });
  if (req.file && !validPdf(req.file)) return res.status(400).json({ message: 'Le modèle doit être un fichier PDF valide.' });

  let replacement;
  let updatedSuccessfully = false;
  try {
    if (req.file) replacement = await savePdf(req.file);
    const previous = await pool.query(
      `SELECT storage_filename FROM admin_required_documents WHERE document_id=$1`,
      [req.params.id]
    );
    if (!previous.rowCount) {
      if (replacement) await removePdf(replacement);
      return res.status(404).json({ message: 'Document introuvable.' });
    }
    const { documentName, description, category, isRequired, isActive } = parsed.values;
    const result = await pool.query(
      `UPDATE admin_required_documents SET
        document_name=$1,description=$2,storage_filename=COALESCE($3,storage_filename),
        is_required=$4,category=$5,is_active=$6,updated_at=NOW()
       WHERE document_id=$7
       RETURNING document_id AS id,document_name AS "documentName",description,
        is_required AS "isRequired",category,is_active AS "isActive",
        created_at AS "createdAt",updated_at AS "updatedAt",TRUE AS "hasTemplate"`,
      [documentName, description, replacement || null, isRequired, category, isActive, req.params.id]
    );
    if (!result.rowCount) {
      if (replacement) await removePdf(replacement);
      return res.status(404).json({ message: 'Document introuvable.' });
    }
    updatedSuccessfully = true;
    if (replacement && previous.rows[0].storage_filename !== replacement) {
      await removePdf(previous.rows[0].storage_filename);
    }
    res.json(result.rows[0]);
  } catch (error) {
    if (replacement && !updatedSuccessfully) {
      await removePdf(replacement).catch((cleanupError) => console.error('Unable to remove unused required-document PDF:', cleanupError));
    }
    next(error);
  }
});

router.delete('/:id', allowRoles('admin'), async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant de document invalide.' });
  try {
    const existing = await pool.query(
      `SELECT is_active FROM admin_required_documents WHERE document_id=$1`,
      [req.params.id]
    );
    if (!existing.rowCount) return res.status(404).json({ message: 'Document introuvable.' });
    if (existing.rows[0].is_active) {
      return res.status(409).json({ message: 'Désactivez le document avant de le supprimer.' });
    }
    const deleted = await pool.query(
      `DELETE FROM admin_required_documents WHERE document_id=$1 AND is_active=FALSE
       RETURNING storage_filename`,
      [req.params.id]
    );
    if (!deleted.rowCount) return res.status(409).json({ message: 'Le document a été réactivé. Actualisez la page et réessayez.' });
    await removePdf(deleted.rows[0].storage_filename);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
