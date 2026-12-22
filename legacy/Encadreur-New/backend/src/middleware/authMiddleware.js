const { requireAuth } = require('../../../../admin/backend/src/security/session.cjs');
const requireRole = (...roles) => (req,res,next) => roles.includes(req.user?.dbRole) ? next() : res.status(403).json({message:'Access denied'});
module.exports = { authenticate: requireAuth, requireRole };
