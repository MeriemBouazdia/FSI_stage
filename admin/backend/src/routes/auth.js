import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();
const roleNames = { ADMIN: 'admin', STUDENT: 'etudiant', SUPERVISOR: 'encadrant', RESPONSABLE: 'admin' };

async function findUser(userId) {
  const result = await pool.query(
    `SELECT u.user_id AS id,u.full_name AS nom,u.email,u.phone,u.role::text AS db_role,
      u.is_active AS actif,s.student_id AS "studentId",s.student_number AS matricule,
      s.study_level AS niveau,s.academic_year AS "anneeAcademique",
      d.department_name AS departement,su.supervisor_id AS "supervisorId",su.specialization AS specialite
     FROM users u
     LEFT JOIN students s ON s.user_id=u.user_id
     LEFT JOIN departments d ON d.department_id=s.department_id
     LEFT JOIN supervisors su ON su.user_id=u.user_id
     WHERE u.user_id=$1`,
    [userId]
  );
  const user = result.rows[0];
  if (!user) return null;
  user.role = roleNames[user.db_role] || user.db_role.toLowerCase();
  delete user.db_role;
  return user;
}

function createToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '8h' });
}

router.post('/register', async (req, res, next) => {
  const { fullName, email, password, level, specialty = '', registrationNumber, departmentId } = req.body;
  if (!fullName?.trim() || !email?.includes('@') || !password || password.length < 8 || !registrationNumber?.trim()) {
    return res.status(400).json({ message: 'Nom, e-mail, matricule et mot de passe d’au moins 8 caractères requis.' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let department = departmentId;
    if (!department) {
      const defaultDepartment = await client.query('SELECT department_id FROM departments ORDER BY department_id LIMIT 1');
      department = defaultDepartment.rows[0]?.department_id;
    }
    if (!department) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Aucun département académique n’est configuré.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await client.query(
      `INSERT INTO users(full_name,email,password_hash,role)
       VALUES($1,$2,$3,'STUDENT') RETURNING user_id`,
      [fullName.trim(), email.trim().toLowerCase(), passwordHash]
    );
    await client.query(
      `INSERT INTO students(user_id,department_id,student_number,study_level)
       VALUES($1,$2,$3,$4)`,
      [created.rows[0].user_id, department, registrationNumber.trim(), level || null]
    );
    await client.query('COMMIT');
    const user = await findUser(created.rows[0].user_id);
    return res.status(201).json({ token: createToken(user), user });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ message: 'Cet e-mail ou matricule est déjà utilisé.' });
    return next(error);
  } finally {
    client.release();
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'E-mail et mot de passe requis.' });
    const result = await pool.query(
      `SELECT user_id,password_hash,is_active FROM users WHERE lower(email)=lower($1)`,
      [email.trim()]
    );
    const row = result.rows[0];
    if (!row || !row.is_active || !(await bcrypt.compare(password, row.password_hash))) {
      return res.status(401).json({ message: 'Identifiants incorrects ou compte désactivé.' });
    }
    const user = await findUser(row.user_id);
    res.json({ token: createToken(user), user });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await findUser(req.user.id);
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable.' });
    res.json(user);
  } catch (error) {
    next(error);
  }
});

router.put('/profile', requireAuth, async (req, res, next) => {
  const { nom, email, telephone, specialite, niveau, anneeAcademique } = req.body;
  if (!nom?.trim() || !email?.includes('@')) return res.status(400).json({ message: 'Nom et e-mail valide requis.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE users SET full_name=$1,email=$2,phone=$3 WHERE user_id=$4`,
      [nom.trim(), email.trim().toLowerCase(), telephone || null, req.user.id]
    );
    if (req.user.role === 'etudiant') {
      await client.query(
        `UPDATE students SET study_level=COALESCE($1,study_level),academic_year=COALESCE($2,academic_year)
         WHERE user_id=$3`,
        [niveau || null, anneeAcademique || null, req.user.id]
      );
    } else if (req.user.role === 'encadrant') {
      await client.query(`UPDATE supervisors SET specialization=$1 WHERE user_id=$2`, [specialite || null, req.user.id]);
    }
    await client.query('COMMIT');
    const user = await findUser(req.user.id);
    res.json(user);
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
});

export default router;
