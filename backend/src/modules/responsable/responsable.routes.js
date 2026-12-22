import { Router } from 'express';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';
const router = Router();
router.get('/dashboard',requireAuth,allowRoles('responsable'),async (_req,res,next)=>{
  try {
    const [counts,statuses] = await Promise.all([
      pool.query(`SELECT
        (SELECT COUNT(*)::int FROM users WHERE role='STUDENT' AND is_active) AS students,
        (SELECT COUNT(*)::int FROM users WHERE role='SUPERVISOR' AND is_active) AS supervisors,
        (SELECT COUNT(*)::int FROM internships) AS internships,
        (SELECT COUNT(*)::int FROM transmissions) AS transmissions`),
      pool.query('SELECT status,COUNT(*)::int AS count FROM transmissions GROUP BY status ORDER BY status')
    ]);
    res.json({...counts.rows[0],statuses:statuses.rows});
  } catch(err){next(err);}
});
export default router;
