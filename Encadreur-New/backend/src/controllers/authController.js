const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const signToken = (user) =>
  jwt.sign({ userId: user.user_id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "8h",
  });

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    const result = await pool.query(
      "SELECT user_id, full_name, email, password_hash, role, is_active FROM users WHERE LOWER(email) = LOWER($1)",
      [email.trim()]
    );
    if (!result.rows.length) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    const user = result.rows[0];
    if (!user.is_active || user.role !== "SUPERVISOR") {
      return res.status(403).json({ message: "This account cannot access the Encadreur interface" });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    await pool.query(
      `INSERT INTO supervisors (user_id,department_id)
       SELECT $1,department_id FROM departments
       ORDER BY department_id LIMIT 1
       ON CONFLICT (user_id) DO NOTHING`,
      [user.user_id]
    );
    res.json({
      token: signToken(user),
      user: { id: user.user_id, fullName: user.full_name, email: user.email, role: "SUPERVISOR" },
    });
  } catch (error) {
    next(error);
  }
};

const register = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { fullName, email, password, departmentId } = req.body;
    if (!fullName?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ message: "Full name, email and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must contain at least 8 characters" });
    }
    await client.query("BEGIN");
    const existing = await client.query("SELECT user_id FROM users WHERE LOWER(email)=LOWER($1)", [email.trim()]);
    if (existing.rows.length) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "An account with this email already exists" });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const created = await client.query(
      "INSERT INTO users (full_name,email,password_hash,role) VALUES ($1,$2,$3,'SUPERVISOR') RETURNING user_id, full_name, email, role",
      [fullName.trim(), email.trim().toLowerCase(), passwordHash]
    );
    const user = created.rows[0];
    let selectedDepartment = departmentId;
    if (!selectedDepartment) {
      const department = await client.query("SELECT department_id FROM departments ORDER BY department_id LIMIT 1");
      selectedDepartment = department.rows[0]?.department_id;
    }
    if (!selectedDepartment) {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "Create a department before registering an Encadreur" });
    }
    await client.query(
      "INSERT INTO supervisors (user_id,department_id) VALUES ($1,$2)",
      [user.user_id, selectedDepartment]
    );
    await client.query("COMMIT");
    res.status(201).json({
      token: signToken(user),
      user: { id: user.user_id, fullName: user.full_name, email: user.email, role: "SUPERVISOR" },
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    next(error);
  } finally {
    client.release();
  }
};

const me = async (req, res) => {
  res.json({ user: { id: req.user.user_id, fullName: req.user.full_name, email: req.user.email, role: req.user.role } });
};

module.exports = { login, register, me };
