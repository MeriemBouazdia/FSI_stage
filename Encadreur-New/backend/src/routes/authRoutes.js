const express = require("express");
const { authenticate, requireRole } = require("../middleware/authMiddleware");
const { login, register, me } = require("../controllers/authController");

const router = express.Router();
router.post("/login", login);
router.post("/register", register);
router.get("/me", authenticate, requireRole("SUPERVISOR"), me);

module.exports = router;
