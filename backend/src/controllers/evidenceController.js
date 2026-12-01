// Proof photos are private: only the report's author and admins can open them.
const fs = require("fs");
const path = require("path");
const pool = require("../config/db");
const { EVIDENCE_DIR } = require("../config/uploads");

const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

async function findEvidence(id) {
  const [rows] = await pool.query(
    `SELECT e.id, e.file_name, e.mime_type, r.user_id, r.status
     FROM report_evidence e JOIN reports r ON r.id = e.report_id WHERE e.id = ?`,
    [id]
  );
  return rows[0] || null;
}

// GET /api/reports/evidence/:id
async function getEvidence(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid photo id" });
    const row = await findEvidence(id);
    // other people get 404, so they cannot even learn that a photo exists
    if (!row || (row.user_id !== req.user.id && req.user.role !== "admin")) return res.status(404).json({ message: "Photo not found" });
    const file = path.join(EVIDENCE_DIR, path.basename(row.file_name));
    if (!fs.existsSync(file)) return res.status(404).json({ message: "Photo not found" });
    res.set({
      "Content-Type": row.mime_type,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    });
    res.sendFile(file);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/reports/evidence/:id   (author only, while the report is still Pending)
async function deleteEvidence(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid photo id" });
    const row = await findEvidence(id);
    if (!row || row.user_id !== req.user.id) return res.status(404).json({ message: "Photo not found" });
    if (row.status !== "Pending") return res.status(403).json({ message: "Photos can only be removed while the report is Pending" });
    await pool.query("DELETE FROM report_evidence WHERE id = ?", [id]);
    try {
      await fs.promises.unlink(path.join(EVIDENCE_DIR, path.basename(row.file_name)));
    } catch (err) {
      if (err.code !== "ENOENT") return next(err);
    }
    res.json({ message: "Photo removed" });
  } catch (err) {
    next(err);
  }
}

module.exports = { getEvidence, deleteEvidence };
