-- Encadreur extension for the existing shared university schema.
-- Compatible with users, students and supervisors tables.

CREATE TABLE IF NOT EXISTS projects (
  project_id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_projects (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  project_id INTEGER NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
  supervisor_id INTEGER NOT NULL REFERENCES supervisors(supervisor_id) ON DELETE CASCADE,
  UNIQUE (student_id, project_id)
);

CREATE TABLE IF NOT EXISTS transmissions (
  transmission_id SERIAL PRIMARY KEY,
  supervisor_id INTEGER NOT NULL REFERENCES supervisors(supervisor_id) ON DELETE CASCADE,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(30) NOT NULL DEFAULT 'sent'
);

CREATE TABLE IF NOT EXISTS transmission_students (
  id SERIAL PRIMARY KEY,
  transmission_id INTEGER NOT NULL REFERENCES transmissions(transmission_id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,
  UNIQUE (transmission_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_student_projects_supervisor ON student_projects(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_student_projects_student ON student_projects(student_id);
CREATE INDEX IF NOT EXISTS idx_transmissions_supervisor ON transmissions(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_transmission_students_student ON transmission_students(student_id);
