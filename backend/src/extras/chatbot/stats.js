// What users reported (APPROVED reports only, and only when there are enough of them).
const pool = require("../../config/db");
const { MIN_APPROVED_REPORTS } = require("../../module2/constants");

async function approvedStats(serviceIds) {
  if (!serviceIds.length) return {};
  try {
    const [rows] = await pool.query(
      `SELECT service_id, COUNT(*) AS n, AVG(amount_paid) AS avg_paid, AVG(waiting_days) AS avg_wait, AVG(visit_count) AS avg_visits
       FROM reports WHERE status = 'Approved' AND service_id IN (?) GROUP BY service_id`,
      [serviceIds]
    );
    const out = {};
    for (const r of rows) {
      const n = Number(r.n);
      out[r.service_id] = n >= MIN_APPROVED_REPORTS
        ? { reports: n, enough: true, avg_amount_paid: Math.round(Number(r.avg_paid)), avg_waiting_days: Math.round(Number(r.avg_wait) * 10) / 10, avg_visits: Math.round(Number(r.avg_visits) * 10) / 10 }
        : { reports: n, enough: false, needed: MIN_APPROVED_REPORTS };
    }
    return out;
  } catch (err) {
    console.warn("Chatbot could not read report statistics:", err.message);
    return {};
  }
}

module.exports = { approvedStats, MIN_APPROVED_REPORTS };
