import {Router} from 'express';
import {pool} from '../../config/db.js';
import {requireAuth,allowRoles} from '../../middleware/auth.js';
const router=Router();
router.use(requireAuth,allowRoles('admin'));
const queries={
 departements:'SELECT department_id AS id,department_name AS nom FROM departments ORDER BY department_name',
 specialites:"SELECT DISTINCT specialization AS id,specialization AS nom FROM supervisors WHERE specialization IS NOT NULL AND specialization<>'' ORDER BY specialization",
 promotions:"SELECT DISTINCT academic_year AS id,academic_year AS nom FROM students WHERE academic_year IS NOT NULL AND academic_year<>'' ORDER BY academic_year",
};
router.get('/:kind',async(req,res,next)=>{try{const sql=Object.hasOwn(queries,req.params.kind)&&queries[req.params.kind];if(!sql)return res.sendStatus(404);res.json((await pool.query(sql)).rows)}catch(e){next(e)}});
router.post('/departements',async(req,res,next)=>{try{const nom=req.body.nom;if(typeof nom!=='string'||!nom.trim()||nom.trim().length>150)return res.status(400).json({message:'Nom invalide.'});res.status(201).json((await pool.query('INSERT INTO departments(department_name) VALUES($1) RETURNING department_id AS id,department_name AS nom',[nom.trim()])).rows[0])}catch(e){next(e)}});
export default router;
