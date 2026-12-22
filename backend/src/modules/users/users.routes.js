import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../../config/db.js';
import { requireAuth, allowRoles } from '../../middleware/auth.js';

const router = Router();
const toDatabaseRole = { etudiant: 'STUDENT', encadrant: 'SUPERVISOR', admin: 'ADMIN', responsable:'RESPONSABLE' };
const toAppRole = { ADMIN: 'admin', STUDENT: 'etudiant', SUPERVISOR: 'encadrant', RESPONSABLE: 'responsable' };
router.use(requireAuth);

router.get('/', allowRoles('admin'), async (req, res, next) => {
  try {
    const role = req.query.role;
    const search = (req.query.search || '').trim();
    const params = [];
    const where = [];
    if (role && toDatabaseRole[role]) {
      params.push(toDatabaseRole[role]);
      where.push(`u.role::text=$${params.length}`);
    } else if (role) {
      return res.status(400).json({ message: 'Rôle utilisateur inconnu.' });
    }
    if (search) {
      params.push(`%${search}%`);
      const index = params.length;
      where.push(`(u.full_name ILIKE $${index} OR u.email ILIKE $${index}
        OR COALESCE(s.student_number,'') ILIKE $${index}
        OR COALESCE(su.specialization,'') ILIKE $${index})`);
    }
    const result = await pool.query(
      `SELECT u.user_id AS id,u.full_name AS nom,u.email,u.phone AS telephone,
        u.role::text AS db_role,u.is_active AS actif,u.created_at,
        s.student_id AS "studentId",s.student_number AS matricule,s.study_level AS niveau,
        s.academic_year AS "anneeAcademique",d.department_name AS departement,
        su.supervisor_id AS "supervisorId",su.specialization AS specialite
       FROM users u
       LEFT JOIN students s ON s.user_id=u.user_id
       LEFT JOIN departments d ON d.department_id=COALESCE(s.department_id,
         (SELECT su_department.department_id FROM supervisors su_department WHERE su_department.user_id=u.user_id))
       LEFT JOIN supervisors su ON su.user_id=u.user_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY u.full_name`,
      params
    );
    res.json(result.rows.map(({ db_role, ...user }) => ({ ...user, role: toAppRole[db_role] || db_role.toLowerCase() })));
  } catch (error) {
    next(error);
  }
});

router.post('/', allowRoles('admin'), async (req, res, next) => {
  const { nom, email, password, role = 'etudiant', matricule, niveau, anneeAcademique, specialite, telephone, departmentId } = req.body;
  const dbRole = Object.hasOwn(toDatabaseRole,role) ? toDatabaseRole[role] : null;
  if (typeof nom!=='string'||!nom.trim()||nom.length>150||typeof email!=='string'||!email.includes('@')||email.length>150||!dbRole||typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72) {
    return res.status(400).json({ message: 'Nom, e-mail, rôle et mot de passe d’au moins 8 caractères requis.' });
  }
  if (role === 'etudiant' && !matricule?.trim()) {
    return res.status(400).json({ message: 'Le matricule étudiant est obligatoire.' });
  }
  let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    let profileDepartmentId = departmentId;
    if (['etudiant','encadrant'].includes(role) && !profileDepartmentId) {
      const department = await client.query('SELECT department_id FROM departments ORDER BY department_id LIMIT 1');
      profileDepartmentId = department.rows[0]?.department_id;
    }
    if (['etudiant','encadrant'].includes(role) && !profileDepartmentId) {
      await client?.query('ROLLBACK');
      return res.status(400).json({ message: 'Aucun département académique n’est configuré.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await client.query(
      `INSERT INTO users(full_name,email,password_hash,role,phone)
       VALUES($1,$2,$3,$4,$5) RETURNING user_id`,
      [nom.trim(), email.trim().toLowerCase(), passwordHash, dbRole, telephone || null]
    );
    if (role === 'etudiant') {
      await client.query(
        `INSERT INTO students(user_id,department_id,student_number,study_level,academic_year)
         VALUES($1,$2,$3,$4,$5)`,
        [created.rows[0].user_id, profileDepartmentId, matricule.trim(), niveau || null, anneeAcademique || null]
      );
    } else if (role === 'encadrant') {
      await client.query(
        `INSERT INTO supervisors(user_id,department_id,specialization) VALUES($1,$2,$3)`,
        [created.rows[0].user_id, profileDepartmentId, specialite || null]
      );
    }
    await client.query('COMMIT');
    res.status(201).json({ id: created.rows[0].user_id, nom: nom.trim(), email: email.trim().toLowerCase(), role, actif: true, matricule: matricule || null });
  } catch (error) {
    await client?.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ message: 'Cet e-mail ou matricule est déjà utilisé.' });
    next(error);
  } finally {
    client?.release();
  }
});

router.put('/:id', allowRoles('admin'), async (req, res, next) => {
  const { nom, email, telephone, matricule, niveau, anneeAcademique, specialite } = req.body;
  if (typeof nom!=='string'||!nom.trim()||nom.length>150||typeof email!=='string'||!email.includes('@')||email.length>150) return res.status(400).json({ message: 'Nom et e-mail valide requis.' });
  let client;
  try {
    client=await pool.connect();
    await client.query('BEGIN');
    const updated = await client.query(
      `UPDATE users SET full_name=$1,email=$2,phone=$3 WHERE user_id=$4
       RETURNING user_id AS id,full_name AS nom,email,role::text AS db_role,is_active AS actif`,
      [nom.trim(), email.trim().toLowerCase(), telephone || null, req.params.id]
    );
    if (!updated.rowCount) {
      await client?.query('ROLLBACK');
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }
    const role = toAppRole[updated.rows[0].db_role];
    if (role === 'etudiant') {
      await client.query(
        `UPDATE students SET student_number=COALESCE($1,student_number),
          study_level=COALESCE($2,study_level),academic_year=COALESCE($3,academic_year)
         WHERE user_id=$4`,
        [matricule || null, niveau || null, anneeAcademique || null, req.params.id]
      );
    } else if (role === 'encadrant') {
      await client.query(`UPDATE supervisors SET specialization=$1 WHERE user_id=$2`, [specialite || null, req.params.id]);
    }
    await client.query('COMMIT');
    const { db_role, ...user } = updated.rows[0];
    res.json({ ...user, role: toAppRole[db_role] || db_role.toLowerCase() });
  } catch (error) {
    await client?.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ message: 'Cet e-mail ou matricule est déjà utilisé.' });
    next(error);
  } finally {
    client?.release();
  }
});

router.patch('/:id/toggle', allowRoles('admin'), async (req, res, next) => {
  try {
    if (Number(req.params.id) === Number(req.user.id)) return res.status(400).json({ message: 'Vous ne pouvez pas désactiver votre propre compte.' });
    const result = await pool.query(
      `UPDATE users SET is_active=NOT is_active WHERE user_id=$1
       RETURNING user_id AS id,full_name AS nom,email,role::text AS db_role,is_active AS actif`,
      [req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ message: 'Utilisateur introuvable.' });
    const { db_role, ...user } = result.rows[0];
    res.json({ ...user, role: toAppRole[db_role] || db_role.toLowerCase() });
  } catch (error) {
    next(error);
  }
});

export default router;
