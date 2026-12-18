const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const router = express.Router();

function requireStudent(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentification requise.' });
  }

  try {
    const user = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
    if (user.role !== 'etudiant') {
      return res.status(403).json({ message: 'Accès réservé aux étudiants.' });
    }
    if (!Number.isSafeInteger(Number(user.id)) || Number(user.id) <= 0) {
      return res.status(401).json({ message: 'Session invalide.' });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Session invalide ou expirée.' });
  }
}

router.use(requireStudent);

router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT notification_id AS id,title,message,is_read,created_at
       FROM notifications
       WHERE user_id=$1
       ORDER BY created_at DESC,notification_id DESC`,
      [Number(req.user.id)]
    );
    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await pool.query(
      'UPDATE notifications SET is_read=TRUE WHERE user_id=$1',
      [Number(req.user.id)]
    );
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:notificationId/read', async (req, res, next) => {
  if (!/^[1-9]\d*$/.test(req.params.notificationId)) {
    return res.status(400).json({ message: 'Identifiant de notification invalide.' });
  }

  try {
    const result = await pool.query(
      `UPDATE notifications SET is_read=TRUE
       WHERE notification_id=$1 AND user_id=$2
       RETURNING notification_id`,
      [Number(req.params.notificationId), Number(req.user.id)]
    );
    if (!result.rowCount) {
      return res.status(404).json({ message: 'Notification introuvable.' });
    }
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
