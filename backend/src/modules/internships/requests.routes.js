import { Router } from 'express';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function validId(value) {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
}

router.get('/', allowRoles('admin', 'encadrant'), async (req, res, next) => {
  const where = req.user.role === 'encadrant' ? 'WHERE supervisor_user.user_id=$1' : '';
  const params = req.user.role === 'encadrant' ? [req.user.id] : [];
  try {
    const result = await pool.query(
      `SELECT t.transmission_id AS id,
        CASE WHEN t.status='sent' THEN 'pending' ELSE t.status END AS status,
        t.admin_comment,t.sent_at AS submitted_at,
        supervisor_user.full_name AS supervisor_name,supervisor_user.email AS supervisor_email,
        COALESCE(
          json_agg(json_build_object(
            'id',student_user.user_id,
            'name',student_user.full_name,
            'matricule',s.student_number,
            'level',s.study_level,
            'specialty',NULL::text
          )) FILTER (WHERE student_user.user_id IS NOT NULL),
          '[]'::json
        ) AS students
       FROM transmissions t
       JOIN supervisors supervisor ON supervisor.supervisor_id=t.supervisor_id
       JOIN users supervisor_user ON supervisor_user.user_id=supervisor.user_id
       LEFT JOIN transmission_students ts ON ts.transmission_id=t.transmission_id
       LEFT JOIN students s ON s.student_id=ts.student_id
       LEFT JOIN users student_user ON student_user.user_id=s.user_id
       ${where}
       GROUP BY t.transmission_id,supervisor_user.full_name,supervisor_user.email
       ORDER BY t.sent_at DESC`,
      params
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.post('/', allowRoles('encadrant'), async (req, res, next) => {
  const inputIds = req.body.studentIds;
  if (!Array.isArray(inputIds) || !inputIds.length || inputIds.length>500) {
    return res.status(400).json({ message: 'Sélectionnez au moins un étudiant.' });
  }
  const studentUserIds = [...new Set(inputIds.map(Number))];
  if (studentUserIds.some((id) => !Number.isSafeInteger(id) || id < 1 || id > 2147483647)) {
    return res.status(400).json({ message: 'La sélection des étudiants est invalide.' });
  }

  let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    const supervisor = await client.query(
      `SELECT supervisor_id,department_id FROM supervisors WHERE user_id=$1 FOR SHARE`,
      [req.user.id]
    );
    if (!supervisor.rowCount) {
      await client?.query('ROLLBACK');
      return res.status(403).json({ message: 'Profil encadrant introuvable.' });
    }

    const students = await client.query(
      `SELECT s.student_id,s.user_id
       FROM students s JOIN users u ON u.user_id=s.user_id
       WHERE s.user_id=ANY($1::int[]) AND u.role='STUDENT' AND u.is_active=TRUE
       AND (s.department_id=$2 OR EXISTS(SELECT 1 FROM student_projects sp WHERE sp.student_id=s.student_id AND sp.supervisor_id=$3) OR EXISTS(SELECT 1 FROM supervisor_assignments sa JOIN internships i ON i.internship_id=sa.internship_id JOIN applications a ON a.application_id=i.application_id WHERE a.student_id=s.student_id AND sa.supervisor_id=$3))
       FOR SHARE OF s,u`,
      [studentUserIds,supervisor.rows[0].department_id,supervisor.rows[0].supervisor_id]
    );
    if (students.rowCount !== studentUserIds.length) {
      await client?.query('ROLLBACK');
      return res.status(400).json({ message: 'Un ou plusieurs étudiants sont introuvables ou désactivés.' });
    }

    const transmission = await client.query(
      `INSERT INTO transmissions(supervisor_id,sent_at,status)
       VALUES($1,NOW(),'sent')
       RETURNING transmission_id AS id,sent_at AS submitted_at`,
      [supervisor.rows[0].supervisor_id]
    );
    for (const student of students.rows) {
      await client.query(
        `INSERT INTO transmission_students(transmission_id,student_id)
         VALUES($1,$2)`,
        [transmission.rows[0].id, student.student_id]
      );
    }
    await client.query(
      `INSERT INTO notifications(user_id,title,message)
       SELECT user_id,'Nouvelle liste de besoins',
         'Un encadrant a soumis une liste d’étudiants nécessitant un stage.'
       FROM users WHERE role='ADMIN'`
    );
    await client.query('COMMIT');
    res.status(201).json({
      id: transmission.rows[0].id,
      status: 'pending',
      admin_comment: null,
      submitted_at: transmission.rows[0].submitted_at,
    });
  } catch (error) {
    await client?.query('ROLLBACK').catch((rollbackError) => {
      console.error('Unable to roll back internship request submission:', rollbackError);
    });
    next(error);
  } finally {
    client?.release();
  }
});

router.patch('/:id/status', allowRoles('admin'), async (req, res, next) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ message: 'Identifiant de demande invalide.' });
  }
  const { status, adminComment = '' } = req.body;
  if (!['pending', 'processing', 'processed', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Statut invalide.' });
  }
  if (typeof adminComment !== 'string' || adminComment.length > 5000) {
    return res.status(400).json({ message: 'Le commentaire ne peut pas dépasser 5 000 caractères.' });
  }

  try {
    const result = await pool.query(
      `UPDATE transmissions SET status=$1,admin_comment=$2
       WHERE transmission_id=$3
       RETURNING transmission_id AS id,status,admin_comment,sent_at AS submitted_at`,
      [status, adminComment.trim() || null, req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: 'Demande introuvable.' });
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

export default router;
