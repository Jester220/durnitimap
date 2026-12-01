const pool = require("../config/db");
const { calculateVerificationScore } = require("../services/reportVerification");

const STATUSES = ["Pending", "Approved", "Rejected", "Flagged"];

// GET /api/reports/mine?status=Pending   (login required)
// Returns only the logged-in user's own reports. user_id is never sent back.
async function getMyReports(req, res, next) {
  try {
    const status = String(req.query.status || "");
    const where = ["r.user_id = ?"];
    const params = [req.user.id];

    if (status) {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      where.push("r.status = ?");
      params.push(status);
    }

    const [rows] = await pool.query(
      `SELECT r.id, r.amount_paid, r.waiting_days, r.visit_count, r.description,
              r.status, r.created_at, r.verification_score, r.evidence_score,
              r.completeness_score, r.user_information_score,
              o.id AS office_id, o.name AS office_name,
              s.id AS service_id, s.name AS service_name
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       WHERE ${where.join(" AND ")}
       ORDER BY r.created_at DESC`,
      params
    );

    const [evidenceRows] = await pool.query(
      `SELECT e.id, e.report_id
       FROM report_evidence e
       JOIN reports r ON r.id = e.report_id
       WHERE ${where.join(" AND ")}
       ORDER BY e.id`,
      params
    );
    const evidenceByReport = new Map();
    evidenceRows.forEach((evidence) => {
      const list = evidenceByReport.get(evidence.report_id) || [];
      list.push({ id: evidence.id });
      evidenceByReport.set(evidence.report_id, list);
    });

    const [countRows] = await pool.query(
      "SELECT status, COUNT(*) AS total FROM reports WHERE user_id = ? GROUP BY status",
      [req.user.id]
    );
    const counts = { Pending: 0, Approved: 0, Rejected: 0, Flagged: 0 };
    countRows.forEach((c) => {
      counts[c.status] = c.total;
    });

    const reports = rows.map((r) => {
      const photos = evidenceByReport.get(r.id) || [];
      const verification = r.verification_score === null
        ? calculateVerificationScore({
            description: r.description,
            evidenceCount: photos.length,
            officeId: Number(r.office_id),
            serviceId: Number(r.service_id),
            amountPaid: Number(r.amount_paid),
            waitingDays: Number(r.waiting_days),
            visitCount: Number(r.visit_count),
          })
        : {
            verification_score: Number(r.verification_score),
            evidence_score: Number(r.evidence_score),
            completeness_score: Number(r.completeness_score),
            user_information_score: Number(r.user_information_score),
          };
      return {
        ...r,
        amount_paid: Number(r.amount_paid),
        evidence: photos,
        ...verification,
      };
    });
    res.json({ reports, counts });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMyReports };