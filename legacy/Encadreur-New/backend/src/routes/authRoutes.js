const express = require('express');
const router = express.Router();
router.use((_req,res) => res.status(410).json({message:'Use the shared /api/auth endpoint.'}));
module.exports = router;
