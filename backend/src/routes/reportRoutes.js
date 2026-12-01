const express = require("express");
const auth = require("../middleware/auth");
const { createReport, listPublicReports, flagReport } = require("../controllers/reportController");
const { getMyReports } = require("../controllers/myReportsController");
const uploadPhotos = require("../middleware/uploadPhotos");
const { getEvidence, deleteEvidence } = require("../controllers/evidenceController");

const router = express.Router();

router.get("/public", listPublicReports);
router.get("/evidence/:id", auth, getEvidence);
router.delete("/evidence/:id", auth, deleteEvidence);
router.post("/:id/flags", auth, flagReport);
router.post("/", auth, uploadPhotos, createReport);
router.get("/mine", auth, getMyReports);

module.exports = router;