import pool from '../admin/backend/src/config/pool.cjs';
const contract={
 users:'user_id full_name email password_hash role phone is_active',
 departments:'department_id department_name',
 students:'student_id user_id department_id student_number study_level academic_year',
 supervisors:'supervisor_id user_id department_id specialization',
 companies:'company_id company_name',
 internship_offers:'offer_id company_id created_by title description domain start_date end_date available_positions status published_at created_at',
 applications:'application_id student_id offer_id cv_url status applied_at reviewed_by reviewed_at',
 internships:'internship_id application_id title start_date end_date status description',
 supervisor_assignments:'assignment_id internship_id supervisor_id progression assigned_at',
 reports:'report_id internship_id title file_url submitted_at feedback',
 evaluations:'evaluation_id assignment_id grade comments evaluated_at',
 notifications:'notification_id user_id title message is_read created_at',
 projects:'project_id title description',
 student_projects:'student_id project_id supervisor_id',
 transmissions:'transmission_id supervisor_id sent_at status admin_comment',
 transmission_students:'transmission_id student_id',
 student_documents:'document_id student_id document_code original_filename storage_filename mime_type file_size status admin_comment reviewed_by reviewed_at uploaded_at updated_at official_student_list_id official_check_status official_check_details official_checked_at',
 document_sheets:'id document_number document_type status updated_at',
 document_distributions:'id document_sheet_id student_id distributed_by academic_year signature_data signature_status signed_at withdrawn_at returned_at status',
 document_tracking:'distribution_id event_type actor_id details',
 admin_required_documents:'document_id document_name description is_required category is_active storage_filename',
 official_student_lists:'list_id academic_year status',
 official_student_list_entries:'entry_id list_id normalized_student_number normalized_person_name given_name surname',
 official_student_verification_alerts:'student_document_id official_student_list_id verification_status details',
};
let client;
try{
 client=await pool.connect();
 await client.query('BEGIN READ ONLY');
 const db=await client.query('SELECT current_database() AS name');
 if(db.rows[0].name!=='gestion_stages')throw Error('Unexpected database');
 const rows=(await client.query("SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public'")).rows;
 const columns=new Set(rows.map(r=>r.table_name+'.'+r.column_name));
 const missing=Object.entries(contract).flatMap(([table,cols])=>cols.split(' ').filter(c=>!columns.has(table+'.'+c)).map(c=>table+'.'+c));
 const roles=(await client.query("SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='user_role'")).rows.map(r=>r.enumlabel);
 const type=rows.find(r=>r.table_name==='users'&&r.column_name==='user_id')?.data_type;
 console.log(JSON.stringify({database:db.rows[0].name,userIdType:type,roles,missingColumns:missing},null,2));
 if(missing.length||type!=='integer'||!['ADMIN','STUDENT','SUPERVISOR','RESPONSABLE'].every(r=>roles.includes(r)))process.exitCode=1;
 await client.query('ROLLBACK');
}catch(error){console.error('Read-only database check unavailable:',error.code||error.message);process.exitCode=1;}
finally{client?.release();await pool.end();}
