const express = require("express");
const { authenticate, requireRole } = require("../../middleware/role.cjs");
const controller = require("./encadreur.controller.cjs");

const router = express.Router();
router.use(authenticate, requireRole("SUPERVISOR"));
router.get("/dashboard", controller.dashboard);
router.get("/students", controller.students);
router.get("/projects", controller.projects);
router.post("/transmissions", controller.createTransmission);
router.get("/transmissions", controller.transmissionHistory);
router.get("/follow-up", controller.followUp);

module.exports = router;
