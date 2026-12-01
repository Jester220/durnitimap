const pool = require("../config/db");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { EVIDENCE_DIR, MAX_PHOTOS } = require("../config/uploads");
const { processImage } = require("../services/evidence");
const { calculateVerificationScore } = require("../services/reportVerification");

const FLAG_REASONS = [
  "Personal information",
  "Harassment or hate",
  "Spam or irrelevant",
  "False or harmful claim",
  "Other",
];

const toNumber = (v) => (v === "" || v === null || v === undefined ? NaN : Number(v));
const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

async function listPublicReports(req, res, next) {
  try {
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    if (!Number.isInteger(page) || page < 1 || page > 100000) {
      return res.status(400).json({ message: "Invalid page number" });
    }

    const pageSize = 20;
    const offset = (page - 1) * pageSize;
    const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM reports WHERE status = 'Approved'");
    const [reports] = await pool.query(
      `SELECT r.id, r.amount_paid, r.waiting_days, r.visit_count, r.description, r.created_at,
              o.id AS office_id, o.name AS office_name, s.name AS service_name
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       WHERE r.status = 'Approved'
       ORDER BY r.created_at DESC, r.id DESC
       LIMIT ? OFFSET ?`,
      [pageSize, offset]
    );

    res.json({
      reports: reports.map((r) => ({ ...r, amount_paid: Number(r.amount_paid) })),
      page,
      page_size: pageSize,
      total: Number(total),
    });
  } catch (err) {
    next(err);
  }
}

async function flagReport(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid report id" });

    const reason = String(req.body?.reason ?? "").trim();
    const details = String(req.body?.details ?? "").trim();
    if (!FLAG_REASONS.includes(reason)) {
      return res.status(400).json({ message: "Select a valid reason" });
    }
    if (details.length > 500) {
      return res.status(400).json({ message: "Additional details must be 500 characters or fewer" });
    }

    const [reports] = await pool.query(
      "SELECT id FROM reports WHERE id = ? AND status = 'Approved'",
      [id]
    );
    if (reports.length === 0) return res.status(404).json({ message: "Published report not found" });

    try {
      await pool.query(
        "INSERT INTO report_flags (report_id, user_id, reason, details) VALUES (?, ?, ?, ?)",
        [id, req.user.id, reason, details || null]
      );
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "You have already reported this content" });
      }
      throw err;
    }

    res.status(201).json({ message: "Thanks. An admin will review this report." });
  } catch (err) {
    next(err);
  }
}

async function createReport(req, res, next) {
  try {
    const officeId = toNumber(req.body.office_id);
    const serviceId = toNumber(req.body.service_id);
    const amountPaid = toNumber(req.body.amount_paid);
    const waitingDays = toNumber(req.body.waiting_days);
    const visitCount = toNumber(req.body.visit_count);
    const description = String(req.body.description || "").trim();

    const errors = {};
    if (!Number.isInteger(officeId) || officeId < 1) errors.office_id = "Select an office";
    if (!Number.isInteger(serviceId) || serviceId < 1) errors.service_id = "Select a service";
    if (!Number.isFinite(amountPaid) || amountPaid < 0 || amountPaid > 10000000)
      errors.amount_paid = "Enter the amount you paid in BDT (0 or more)";
    if (!Number.isInteger(waitingDays) || waitingDays < 0 || waitingDays > 3650)
      errors.waiting_days = "Enter waiting time in days (0 to 3650)";
    if (!Number.isInteger(visitCount) || visitCount < 1 || visitCount > 100)
      errors.visit_count = "Enter how many visits it took (1 to 100)";
    if (description.length < 20 || description.length > 2000)
      errors.description = "Description must be 20 to 2000 characters";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please fix the errors", errors });
    }

    const [valid] = await pool.query(
      `SELECT s.id FROM services s
       JOIN offices o ON o.id = s.office_id
       WHERE s.id = ? AND s.office_id = ? AND s.is_active = 1 AND o.is_active = 1`,
      [serviceId, officeId]
    );
    if (valid.length === 0) {
      return res.status(400).json({
        message: "Please fix the errors",
        errors: { service_id: "This service does not belong to the selected office" },
      });
    }


    const [[{ recent }]] = await pool.query(
      "SELECT COUNT(*) AS recent FROM reports WHERE user_id = ? AND created_at > NOW() - INTERVAL 1 DAY",
      [req.user.id]
    );
    if (recent >= 10) {
      return res.status(429).json({ message: "Daily report limit reached. Please try again tomorrow." });
    }

    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length > MAX_PHOTOS) {
      return res.status(400).json({
        message: "Please fix the errors",
        errors: { photos: `You can attach up to ${MAX_PHOTOS} photos` },
      });
    }
    const photos = [];
    try {
      for (const file of files) photos.push(await processImage(file.buffer));
    } catch (err) {
      if (err.code === "BAD_IMAGE") {
        return res.status(400).json({
          message: "Please fix the errors",
          errors: { photos: err.message },
        });
      }
      throw err;
    }

    const connection = await pool.getConnection();
    const savedFiles = [];
    let reportId;
    let transactionStarted = false;
    const verification = calculateVerificationScore({
      description,
      evidenceCount: photos.length,
      officeId,
      serviceId,
      amountPaid,
      waitingDays,
      visitCount,
    });
    try {
      await connection.beginTransaction();
      transactionStarted = true;
      const [result] = await connection.query(
        `INSERT INTO reports
           (user_id, office_id, service_id, amount_paid, waiting_days, visit_count, description,
            verification_score, evidence_score, completeness_score, user_information_score)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id, officeId, serviceId, amountPaid, waitingDays, visitCount, description,
          verification.verification_score, verification.evidence_score,
          verification.completeness_score, verification.user_information_score,
        ]
      );
      reportId = result.insertId;

      for (const photo of photos) {
        const fileName = `${crypto.randomBytes(16).toString("hex")}.jpg`;
        const filePath = path.join(EVIDENCE_DIR, fileName);
        await fs.promises.writeFile(filePath, photo.buffer, { flag: "wx" });
        savedFiles.push(filePath);
        await connection.query(
          `INSERT INTO report_evidence (report_id, file_name, mime_type, size_bytes, width, height)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [reportId, fileName, photo.mime, photo.size, photo.width, photo.height]
        );
      }

      await connection.commit();
      transactionStarted = false;
    } catch (err) {
      if (transactionStarted) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error("Could not roll back report and evidence upload:", rollbackError);
        }
      }
      for (const filePath of savedFiles) {
        try {
          await fs.promises.unlink(filePath);
        } catch (cleanupError) {
          if (cleanupError.code !== "ENOENT") {
            console.error("Could not remove an incomplete evidence upload:", cleanupError);
          }
        }
      }
      throw err;
    } finally {
      connection.release();
    }

    res.status(201).json({
      message: "Report submitted. It will appear publicly only after review.",
      report: { id: reportId, status: "Pending", photo_count: photos.length, ...verification },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createReport, listPublicReports, flagReport, FLAG_REASONS };