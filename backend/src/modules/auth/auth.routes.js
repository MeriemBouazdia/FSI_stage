import { Router } from 'express';
import bcrypt from 'bcryptjs';
import session from '../../middleware/session.cjs';
import { pool } from '../../config/db.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();
const roleNames = session.roles;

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
  user.dbRole = user.db_role;
  delete user.db_role;
  return user;
}

function validEmail(email) { return typeof email === 'string' && email.trim().length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()); }
function validPassword(password) { return typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72; }
function validText(value,max) { return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max; }

router.post('/register', async (req, res, next) => {
  const { fullName, email, password, level, registrationNumber, departmentId } = req.body;
  if (!validText(fullName,150) || !validEmail(email) || !validPassword(password) || !validText(registrationNumber,50) || !['Licence','Master'].includes(level) || (departmentId && (!Number.isSafeInteger(Number(departmentId)) || Number(departmentId)<1))) {
    return res.status(400).json({ message: 'Nom, e-mail, matricule et mot de passe d’au moins 8 caractères requis.' });
  }
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    let department = departmentId;
    if (!department) {
      const defaultDepartment = await client.query('SELECT department_id FROM departments ORDER BY department_id LIMIT 1');
      department = defaultDepartment.rows[0]?.department_id;
    }
    if (!department) {
      await client?.query('ROLLBACK').catch(() => {});
      return res.status(400).json({ message: 'Aucun département académique n’est configuré.' });
    }
    const duplicate=await client.query('SELECT user_id FROM users WHERE lower(email)=lower($1)',[email.trim()]);
    if(duplicate.rowCount)throw Object.assign(new Error('Cet e-mail est déjà utilisé.'),{status:409});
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
    client.release();client=null;
    const user = await findUser(created.rows[0].user_id);
    session.issue(req,res,user.id);
    return res.status(201).json({ user });
  } catch (error) {
    await client?.query('ROLLBACK').catch(() => {});
    if (error.code === '23505') return res.status(409).json({ message: 'Cet e-mail ou matricule est déjà utilisé.' });
    return next(error);
  } finally {
    client?.release();
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!validEmail(email) || typeof password !== 'string' || !password || Buffer.byteLength(password)>72) return res.status(400).json({ message: 'E-mail et mot de passe requis.' });
    const result = await pool.query(
      `SELECT user_id,password_hash,is_active FROM users WHERE lower(email)=lower($1)`,
      [email.trim()]
    );
    const row = result.rows[0];
    if (result.rows.length !== 1 || !row.is_active || !(await bcrypt.compare(password, row.password_hash))) {
      return res.status(401).json({ message: 'Identifiants incorrects ou compte désactivé.' });
    }
    const user = await findUser(row.user_id);
    if (!user?.actif || !Object.hasOwn(roleNames,user.dbRole)) return res.status(401).json({message:'Compte indisponible.'});
    session.issue(req,res,user.id);
    res.json({ user });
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
  if (!validText(nom,150) || !validEmail(email)) return res.status(400).json({ message: 'Nom et e-mail valide requis.' });
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query(
      `UPDATE users SET full_name=$1,email=$2,phone=$3 WHERE user_id=$4`,
      [nom.trim(), email.trim().toLowerCase(), telephone || null, req.user.id]
    );
    if (req.user.role === 'encadrant') {
      await client.query(`UPDATE supervisors SET specialization=$1 WHERE user_id=$2`, [specialite || null, req.user.id]);
    }
    await client.query('COMMIT');
    client.release();client=null;
    const user = await findUser(req.user.id);
    res.json(user);
  } catch (error) {
    await client?.query('ROLLBACK').catch(() => {});
    next(error);
  } finally {
    client?.release();
  }
});

router.post('/logout', (req,res) => { session.logout(req,res); res.status(204).end(); });
router.put('/password', requireAuth, async (req,res,next) => {
  try {
    const { current, next: replacement } = req.body;
    if (typeof current !== 'string' || Buffer.byteLength(current)>72 || !validPassword(replacement)) return res.status(400).json({message:'Mot de passe invalide.'});
    const result = await pool.query('SELECT password_hash FROM users WHERE user_id=$1',[req.user.id]);
    if (!result.rows[0] || !(await bcrypt.compare(current,result.rows[0].password_hash))) return res.status(400).json({message:'Mot de passe actuel incorrect.'});
    const hash = await bcrypt.hash(replacement,12);
    const updated = await pool.query('UPDATE users SET password_hash=$1 WHERE user_id=$2 AND password_hash=$3',[hash,req.user.id,result.rows[0].password_hash]);
    if (!updated.rowCount) return res.status(409).json({message:'Réessayez.'});
    session.revokeUser(req.user.id); session.issue(req,res,req.user.id);
    res.json({success:true});
  } catch(err) { next(err); }
});
router.get('/departments', async (_req,res,next) => {
  try { const result=await pool.query('SELECT department_id,department_name FROM departments ORDER BY department_name'); res.json(result.rows); }
  catch(err) { next(err); }
});
export default router;
