const pool = require("../config/db");

const getSupervisor = async (userId) => {
  const result = await pool.query(
    "SELECT supervisor_id,department_id FROM supervisors WHERE user_id=$1",
    [userId]
  );
  if (!result.rows.length) {
    const department = await pool.query("SELECT department_id FROM departments ORDER BY department_id LIMIT 1");
    if (!department.rows.length) {
      throw new Error("No department is configured");
    }
    const created = await pool.query(
      "INSERT INTO supervisors (user_id,department_id) VALUES ($1,$2) RETURNING supervisor_id,department_id",
      [userId, department.rows[0].department_id]
    );
    return created.rows[0];
  }
  return result.rows[0];
};

const supervisedStudentsQuery = (whereExtra = "") => `
  SELECT DISTINCT s.student_id, s.user_id, s.student_number, s.study_level,
         s.academic_year, d.department_name, d.department_id,
         u.full_name,u.email,
         p.project_id,p.title AS project_title,p.description AS project_description
  FROM students s
  JOIN users u ON u.user_id=s.user_id
  LEFT JOIN departments d ON d.department_id=s.department_id
  LEFT JOIN student_projects sp ON sp.student_id=s.student_id
  LEFT JOIN projects p ON p.project_id=sp.project_id
  ${whereExtra}
`;

const dashboard = async (req, res, next) => {
  try {
    const supervisor = await getSupervisor(req.user.user_id);
    const [students, projects, transmissions, selected, recent] = await Promise.all([
      pool.query(
        `SELECT COUNT(DISTINCT s.student_id) AS count
         FROM students s LEFT JOIN student_projects sp ON sp.student_id=s.student_id
         WHERE sp.supervisor_id=$1 OR s.department_id=$2`,
        [supervisor.supervisor_id, supervisor.department_id]
      ),
      pool.query("SELECT COUNT(*) AS count FROM projects p JOIN student_projects sp ON sp.project_id=p.project_id WHERE sp.supervisor_id=$1", [supervisor.supervisor_id]),
      pool.query("SELECT COUNT(*) AS count FROM transmissions WHERE supervisor_id=$1", [supervisor.supervisor_id]),
      pool.query(
        `SELECT COUNT(DISTINCT ts.student_id) AS count
         FROM transmission_students ts
         JOIN transmissions t ON t.transmission_id=ts.transmission_id
         WHERE t.supervisor_id=$1`,
        [supervisor.supervisor_id]
      ),
      pool.query(
        `SELECT t.transmission_id,t.sent_at,t.status,
                COUNT(ts.student_id)::int AS student_count
         FROM transmissions t
         LEFT JOIN transmission_students ts ON ts.transmission_id=t.transmission_id
         WHERE t.supervisor_id=$1
         GROUP BY t.transmission_id
         ORDER BY t.sent_at DESC LIMIT 5`,
        [supervisor.supervisor_id]
      ),
    ]);
    res.json({
      totalStudents: Number(students.rows[0].count),
      totalProjects: Number(projects.rows[0].count),
      selectedForInternship: Number(selected.rows[0].count),
      totalTransmissions: Number(transmissions.rows[0].count),
      recentActivity: recent.rows.map((row) => ({
        id: row.transmission_id,
        type: "transmission",
        title: `Transmission #${row.transmission_id}`,
        description: `${row.student_count} student(s) sent to the Administrator`,
        date: row.sent_at,
        status: row.status,
      })),
      recentTransmissions: recent.rows,
    });
  } catch (error) {
    next(error);
  }
};

const students = async (req, res, next) => {
  try {
    const supervisor = await getSupervisor(req.user.user_id);
    const { search = "", speciality = "" } = req.query;
    const params = [supervisor.supervisor_id, supervisor.department_id];
    let conditions = "WHERE (sp.supervisor_id=$1 OR s.department_id=$2)";
    if (search) {
      params.push(`%${search}%`);
      conditions += ` AND (u.full_name ILIKE $${params.length} OR s.student_number ILIKE $${params.length} OR u.email ILIKE $${params.length})`;
    }
    if (speciality) {
      params.push(speciality);
      conditions += ` AND d.department_name=$${params.length}`;
    }
    const result = await pool.query(supervisedStudentsQuery(conditions) + " ORDER BY u.full_name", params);
    res.json({ students: result.rows });
  } catch (error) {
    next(error);
  }
};

const projects = async (req, res, next) => {
  try {
    const supervisor = await getSupervisor(req.user.user_id);
    const result = await pool.query(
      `SELECT p.project_id,p.title,p.description,p.created_at,
              COALESCE(json_agg(json_build_object(
                'studentId', s.student_id,
                'studentNumber', s.student_number,
                'fullName', u.full_name,
                'email', u.email
              )) FILTER (WHERE s.student_id IS NOT NULL),'[]') AS students,
              COUNT(DISTINCT s.student_id)::int AS student_count
       FROM projects p
       JOIN student_projects sp ON sp.project_id=p.project_id
       JOIN students s ON s.student_id=sp.student_id
       JOIN users u ON u.user_id=s.user_id
       WHERE sp.supervisor_id=$1
       GROUP BY p.project_id
       ORDER BY p.title`,
      [supervisor.supervisor_id]
    );
    res.json({ projects: result.rows });
  } catch (error) {
    next(error);
  }
};

const createTransmission = async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { studentIds } = req.body;
    if (!Array.isArray(studentIds) || !studentIds.length) {
      return res.status(400).json({ message: "At least one student must be selected" });
    }
    const ids = [...new Set(studentIds.map((id) => Number(id)).filter(Number.isInteger))];
    if (!ids.length || ids.length !== studentIds.length) {
      return res.status(400).json({ message: "Student IDs must be unique integers" });
    }

    const supervisor = await getSupervisor(req.user.user_id);
    await client.query("BEGIN");
    const valid = await client.query(
      `SELECT s.student_id
       FROM students s
       LEFT JOIN student_projects sp ON sp.student_id=s.student_id
       WHERE s.student_id=ANY($1::int[])
         AND (sp.supervisor_id=$2 OR s.department_id=$3)
       GROUP BY s.student_id`,
      [ids, supervisor.supervisor_id, supervisor.department_id]
    );
    if (valid.rows.length !== ids.length) {
      await client.query("ROLLBACK");
      return res.status(400).json({ message: "One or more students are not under your supervision" });
    }
    const transmission = await client.query(
      "INSERT INTO transmissions (supervisor_id,status) VALUES ($1,'sent') RETURNING transmission_id,sent_at,status",
      [supervisor.supervisor_id]
    );
    const transmissionId = transmission.rows[0].transmission_id;
    for (const studentId of ids) {
      await client.query(
        "INSERT INTO transmission_students (transmission_id,student_id) VALUES ($1,$2)",
        [transmissionId, studentId]
      );
    }
    await client.query("COMMIT");
    res.status(201).json({
      message: "Transmission sent successfully",
      transmission: { ...transmission.rows[0], studentCount: ids.length, studentIds: ids },
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    next(error);
  } finally {
    client.release();
  }
};

const transmissionHistory = async (req, res, next) => {
  try {
    const supervisor = await getSupervisor(req.user.user_id);
    const result = await pool.query(
      `SELECT t.transmission_id,t.sent_at,t.status,
              COUNT(ts.student_id)::int AS student_count,
              COALESCE(json_agg(json_build_object(
                'studentId',s.student_id,'studentNumber',s.student_number,
                'fullName',u.full_name,'email',u.email,
                'projectTitle',p.title,'projectDescription',p.description
              ) ORDER BY u.full_name) FILTER (WHERE s.student_id IS NOT NULL),'[]') AS students
       FROM transmissions t
       LEFT JOIN transmission_students ts ON ts.transmission_id=t.transmission_id
       LEFT JOIN students s ON s.student_id=ts.student_id
       LEFT JOIN users u ON u.user_id=s.user_id
       LEFT JOIN student_projects sp ON sp.student_id=s.student_id
       LEFT JOIN projects p ON p.project_id=sp.project_id
       WHERE t.supervisor_id=$1
       GROUP BY t.transmission_id
       ORDER BY t.sent_at DESC`,
      [supervisor.supervisor_id]
    );
    res.json({ transmissions: result.rows });
  } catch (error) {
    next(error);
  }
};

const followUp = async (req, res, next) => {
  try {
    const supervisor = await getSupervisor(req.user.user_id);
    const result = await pool.query(
      `SELECT s.student_id,s.student_number,u.full_name,u.email,s.academic_year,
              d.department_name,p.title AS project_title,
              i.internship_id,i.title AS internship_title,i.status AS internship_status,
              i.start_date,i.end_date
       FROM students s
       JOIN users u ON u.user_id=s.user_id
       LEFT JOIN departments d ON d.department_id=s.department_id
       LEFT JOIN student_projects sp ON sp.student_id=s.student_id
       LEFT JOIN projects p ON p.project_id=sp.project_id
       LEFT JOIN applications a ON a.student_id=s.student_id
       LEFT JOIN internships i ON i.application_id=a.application_id
       LEFT JOIN supervisor_assignments sa ON sa.internship_id=i.internship_id
       WHERE sp.supervisor_id=$1 OR sa.supervisor_id=$1 OR s.department_id=$2
       GROUP BY s.student_id,u.full_name,u.email,s.academic_year,d.department_name,
                p.title,i.internship_id,i.title,i.status,i.start_date,i.end_date
       ORDER BY u.full_name`,
      [supervisor.supervisor_id, supervisor.department_id]
    );
    res.json({ students: result.rows });
  } catch (error) {
    next(error);
  }
};

module.exports = { dashboard, students, projects, createTransmission, transmissionHistory, followUp };
