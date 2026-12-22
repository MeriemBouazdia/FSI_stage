import { Router } from 'express';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function validId(value) {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647;
}

router.get('/mine', allowRoles('etudiant', 'encadrant'), async (req, res, next) => {
  const where = req.user.role === 'encadrant'
    ? 'supervisor_user.user_id=$1'
    : 'student_user.user_id=$1';
  try {
    const result = await pool.query(
      `SELECT a.assignment_id AS id,
        student_user.user_id AS "etudiantId",
        supervisor_user.user_id AS "encadrantId",
        student_user.full_name AS etudiant,
        json_build_object(
          'id',supervisor_user.user_id,
          'nom',supervisor_user.full_name,
          'email',supervisor_user.email
        ) AS encadrant,
        a.progression
       FROM supervisor_assignments a
       JOIN internships i ON i.internship_id=a.internship_id
       JOIN applications app ON app.application_id=i.application_id
       JOIN students s ON s.student_id=app.student_id
       JOIN users student_user ON student_user.user_id=s.user_id
       JOIN supervisors supervisor ON supervisor.supervisor_id=a.supervisor_id
       JOIN users supervisor_user ON supervisor_user.user_id=supervisor.user_id
       WHERE ${where}
       ORDER BY a.assigned_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', allowRoles('encadrant', 'admin'), async (req, res, next) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Identifiant d’affectation invalide.' });
  const progression = Number(req.body.progression);
  if (!Number.isInteger(progression) || progression < 0 || progression > 100) {
    return res.status(400).json({ message: 'La progression doit être un entier entre 0 et 100.' });
  }

  try {
    const result = await pool.query(
      `UPDATE supervisor_assignments a SET progression=$1
       WHERE a.assignment_id=$2 AND (
         $3::text='admin' OR EXISTS (
           SELECT 1 FROM supervisors supervisor
           WHERE supervisor.supervisor_id=a.supervisor_id AND supervisor.user_id=$4
         )
       )
       RETURNING a.assignment_id AS id,a.progression`,
      [progression, req.params.id, req.user.role, req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: 'Affectation introuvable.' });
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

router.get('/students/:etudiantId', allowRoles('admin', 'encadrant'), async (req, res, next) => {
  if (!validId(req.params.etudiantId)) return res.status(400).json({ message: 'Identifiant étudiant invalide.' });

  try {
    const student = await pool.query(
      `SELECT u.user_id AS id,u.full_name AS nom,u.email,
        s.student_number AS matricule,s.study_level AS niveau,
        d.department_name AS departement,NULL::text AS specialite
       FROM users u
       JOIN students s ON s.user_id=u.user_id
       LEFT JOIN departments d ON d.department_id=s.department_id
       WHERE u.user_id=$1 AND u.role='STUDENT'
         AND ($2::text='admin' OR EXISTS (
           SELECT 1
           FROM supervisor_assignments a
           JOIN supervisors supervisor ON supervisor.supervisor_id=a.supervisor_id
           JOIN internships i ON i.internship_id=a.internship_id
           JOIN applications app ON app.application_id=i.application_id
           JOIN students assigned_student ON assigned_student.student_id=app.student_id
           WHERE assigned_student.user_id=u.user_id AND supervisor.user_id=$3
         ))`,
      [req.params.etudiantId, req.user.role, req.user.id]
    );
    if (!student.rowCount) return res.status(404).json({ message: 'Étudiant introuvable.' });

    const assignmentResult = await pool.query(
      `SELECT a.assignment_id AS id,a.progression,
        i.internship_id AS stage_id,i.title AS stage_title,i.status::text AS stage_status
       FROM supervisor_assignments a
       JOIN internships i ON i.internship_id=a.internship_id
       JOIN applications app ON app.application_id=i.application_id
       JOIN students s ON s.student_id=app.student_id
       JOIN supervisors supervisor ON supervisor.supervisor_id=a.supervisor_id
       WHERE s.user_id=$1
         AND ($2::text='admin' OR supervisor.user_id=$3)
       ORDER BY a.assigned_at DESC
       LIMIT 1`,
      [req.params.etudiantId, req.user.role, req.user.id]
    );
    const assignmentRow = assignmentResult.rows[0];
    let reports = [];
    if (assignmentRow) {
      const reportResult = await pool.query(
        `SELECT report_id AS id,title AS nom,submitted_at AS date,feedback AS remarque
         FROM reports WHERE internship_id=$1 ORDER BY submitted_at DESC`,
        [assignmentRow.stage_id]
      );
      reports = reportResult.rows;
    }

    res.json({
      etudiant: student.rows[0],
      stage: assignmentRow
        ? { id: assignmentRow.stage_id, titre: assignmentRow.stage_title, statut: assignmentRow.stage_status }
        : null,
      assignment: assignmentRow ? { id: assignmentRow.id, progression: assignmentRow.progression } : null,
      reports,
      evaluation: null,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
