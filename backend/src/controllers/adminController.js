const pool = require("../config/db");
const fs = require("fs");
const path = require("path");
const { EVIDENCE_DIR } = require("../config/uploads");
const { calculateVerificationScore } = require("../services/reportVerification");

const REPORT_STATUSES = ["Pending", "Approved", "Rejected", "Flagged"];
const DIVISIONS = ["Barishal", "Chattogram", "Dhaka", "Khulna", "Mymensingh", "Rajshahi", "Rangpur", "Sylhet"];

const clean = (v) => String(v ?? "").trim();
const orNull = (v) => {
  const t = clean(v);
  return t === "" ? null : t;
};
const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};
const toCoord = (v) => {
  const t = clean(v);
  return t === "" ? null : Number(t);
};
const toActive = (v) => (v === false || v === 0 || v === "0" ? 0 : 1);
const fail = (res, errors) => res.status(400).json({ message: "Please fix the errors", errors });

function validateOffice(body) {
  const v = {
    name: clean(body.name),
    name_bn: orNull(body.name_bn),
    type: clean(body.type),
    division: clean(body.division),
    district: clean(body.district),
    upazila: orNull(body.upazila),
    address: orNull(body.address),
    contact_info: orNull(body.contact_info),
    latitude: toCoord(body.latitude),
    longitude: toCoord(body.longitude),
    is_active: toActive(body.is_active),
  };
  const errors = {};
  if ((v.latitude === null) !== (v.longitude === null)) {
    errors.latitude = "Enter both latitude and longitude, or leave both empty";
  } else if (v.latitude !== null) {
    if (!Number.isFinite(v.latitude) || v.latitude < 20.5 || v.latitude > 26.8)
      errors.latitude = "Latitude must be a number between 20.5 and 26.8 (Bangladesh)";
    if (!Number.isFinite(v.longitude) || v.longitude < 88.0 || v.longitude > 92.8)
      errors.longitude = "Longitude must be a number between 88.0 and 92.8 (Bangladesh)";
  }
  if (v.name.length < 3 || v.name.length > 150) errors.name = "Name must be 3 to 150 characters";
  if (v.name_bn && v.name_bn.length > 150) errors.name_bn = "Bangla name is too long (max 150)";
  if (v.type.length < 2 || v.type.length > 80) errors.type = "Office type must be 2 to 80 characters";
  if (!DIVISIONS.includes(v.division)) errors.division = "Select a division";
  if (v.district.length < 2 || v.district.length > 50) errors.district = "District must be 2 to 50 characters";
  if (v.upazila && v.upazila.length > 50) errors.upazila = "Upazila is too long (max 50)";
  if (v.address && v.address.length > 255) errors.address = "Address is too long (max 255)";
  if (v.contact_info && v.contact_info.length > 150) errors.contact_info = "Contact info is too long (max 150)";
  return { v, errors };
}

function validateService(body) {
  const documents = clean(body.required_documents)
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .join("\n");

  const days = body.processing_days;
  const v = {
    name: clean(body.name),
    name_bn: orNull(body.name_bn),
    description: orNull(body.description),
    official_fee: body.official_fee === "" ? NaN : Number(body.official_fee),
    processing_days: days === "" || days === null || days === undefined ? null : Number(days),
    required_documents: documents === "" ? null : documents,
    source_note: orNull(body.source_note),
    is_active: toActive(body.is_active),
  };
  const errors = {};
  if (v.name.length < 2 || v.name.length > 150) errors.name = "Service name must be 2 to 150 characters";
  if (v.name_bn && v.name_bn.length > 150) errors.name_bn = "Bangla name is too long (max 150)";
  if (v.description && v.description.length > 2000) errors.description = "Description is too long (max 2000)";
  if (!Number.isFinite(v.official_fee) || v.official_fee < 0 || v.official_fee > 10000000)
    errors.official_fee = "Enter the official fee in BDT (0 or more)";
  if (v.processing_days !== null && (!Number.isInteger(v.processing_days) || v.processing_days < 0 || v.processing_days > 3650))
    errors.processing_days = "Processing days must be a whole number from 0 to 3650";
  if (v.required_documents && v.required_documents.length > 2000)
    errors.required_documents = "Required documents text is too long (max 2000)";
  if (v.source_note && v.source_note.length > 255) errors.source_note = "Source note is too long (max 255)";
  return { v, errors };
}


async function listOffices(req, res, next) {
  try {
    const q = clean(req.query.q).slice(0, 100);
    const like = `%${q}%`;
    const [offices] = await pool.query(
      `SELECT o.id, o.name, o.name_bn, o.type, o.division, o.district, o.is_active,
              (SELECT COUNT(*) FROM services s WHERE s.office_id = o.id AND s.is_active = 1) AS service_count
       FROM offices o
       WHERE (? = '' OR o.name LIKE ? OR o.name_bn LIKE ? OR o.district LIKE ?)
       ORDER BY o.name
       LIMIT 200`,
      [q, like, like, like]
    );
    res.json({ offices });
  } catch (err) {
    next(err);
  }
}

async function getOffice(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid office id" });

    const [offices] = await pool.query("SELECT * FROM offices WHERE id = ?", [id]);
    if (offices.length === 0) return res.status(404).json({ message: "Office not found" });

    const [rows] = await pool.query(
      `SELECT s.id, s.name, s.name_bn, s.description, s.is_active,
              i.official_fee, i.processing_days, i.required_documents, i.source_note
       FROM services s
       LEFT JOIN service_info i ON i.service_id = s.id
       WHERE s.office_id = ?
       ORDER BY s.name`,
      [id]
    );
    const services = rows.map((r) => ({
      ...r,
      official_fee: r.official_fee === null ? null : Number(r.official_fee),
    }));

    res.json({ office: offices[0], services });
  } catch (err) {
    next(err);
  }
}


async function createOffice(req, res, next) {
  try {
    const { v, errors } = validateOffice(req.body);
    if (Object.keys(errors).length > 0) return fail(res, errors);

    const [result] = await pool.query(
      `INSERT INTO offices (name, name_bn, type, division, district, upazila, address, contact_info, latitude, longitude, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [v.name, v.name_bn, v.type, v.division, v.district, v.upazila, v.address, v.contact_info, v.latitude, v.longitude, v.is_active]
    );
    res.status(201).json({ id: result.insertId, message: "Office added" });
  } catch (err) {
    next(err);
  }
}


async function updateOffice(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid office id" });

    const [found] = await pool.query("SELECT id FROM offices WHERE id = ?", [id]);
    if (found.length === 0) return res.status(404).json({ message: "Office not found" });

    const { v, errors } = validateOffice(req.body);
    if (Object.keys(errors).length > 0) return fail(res, errors);

    await pool.query(
      `UPDATE offices SET name = ?, name_bn = ?, type = ?, division = ?, district = ?,
              upazila = ?, address = ?, contact_info = ?, latitude = ?, longitude = ?, is_active = ?
       WHERE id = ?`,
      [v.name, v.name_bn, v.type, v.division, v.district, v.upazila, v.address, v.contact_info, v.latitude, v.longitude, v.is_active, id]
    );
    res.json({ id, message: "Office updated" });
  } catch (err) {
    next(err);
  }
}


async function setOfficeActive(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid office id" });

    const [found] = await pool.query("SELECT id FROM offices WHERE id = ?", [id]);
    if (found.length === 0) return res.status(404).json({ message: "Office not found" });

    await pool.query("UPDATE offices SET is_active = ? WHERE id = ?", [toActive(req.body.is_active), id]);
    res.json({ message: "Office status updated" });
  } catch (err) {
    next(err);
  }
}

async function saveInfo(conn, serviceId, v) {
  await conn.query(
    `INSERT INTO service_info (service_id, official_fee, processing_days, required_documents, source_note)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE official_fee = VALUES(official_fee),
                             processing_days = VALUES(processing_days),
                             required_documents = VALUES(required_documents),
                             source_note = VALUES(source_note)`,
    [serviceId, v.official_fee, v.processing_days, v.required_documents, v.source_note]
  );
}


async function createService(req, res, next) {
  const officeId = toId(req.params.officeId);
  if (!officeId) return res.status(400).json({ message: "Invalid office id" });

  const { v, errors } = validateService(req.body);
  if (Object.keys(errors).length > 0) return fail(res, errors);

  let conn;
  try {
    const [found] = await pool.query("SELECT id FROM offices WHERE id = ?", [officeId]);
    if (found.length === 0) return res.status(404).json({ message: "Office not found" });

    
    conn = await pool.getConnection();
    await conn.beginTransaction();
    const [result] = await conn.query(
      "INSERT INTO services (office_id, name, name_bn, description, is_active) VALUES (?, ?, ?, ?, ?)",
      [officeId, v.name, v.name_bn, v.description, v.is_active]
    );
    await saveInfo(conn, result.insertId, v);
    await conn.commit();

    res.status(201).json({ id: result.insertId, message: "Service added" });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) conn.release();
  }
}

async function updateService(req, res, next) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ message: "Invalid service id" });

  const { v, errors } = validateService(req.body);
  if (Object.keys(errors).length > 0) return fail(res, errors);

  let conn;
  try {
    const [found] = await pool.query("SELECT id FROM services WHERE id = ?", [id]);
    if (found.length === 0) return res.status(404).json({ message: "Service not found" });

    conn = await pool.getConnection();
    await conn.beginTransaction();
    await conn.query(
      "UPDATE services SET name = ?, name_bn = ?, description = ?, is_active = ? WHERE id = ?",
      [v.name, v.name_bn, v.description, v.is_active, id]
    );
    await saveInfo(conn, id, v);
    await conn.commit();

    res.json({ id, message: "Service updated" });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) conn.release();
  }
}


async function setServiceActive(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid service id" });

    const [found] = await pool.query("SELECT id FROM services WHERE id = ?", [id]);
    if (found.length === 0) return res.status(404).json({ message: "Service not found" });

    await pool.query("UPDATE services SET is_active = ? WHERE id = ?", [toActive(req.body.is_active), id]);
    res.json({ message: "Service status updated" });
  } catch (err) {
    next(err);
  }
}

const isIsoDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

async function reportStatistics(req, res, next) {
  try {
    const officeId = toId(req.query.office_id);
    const serviceId = toId(req.query.service_id);
    const division = clean(req.query.division).slice(0, 50);
    const district = clean(req.query.district).slice(0, 50);
    const upazila = clean(req.query.upazila).slice(0, 50);
    const from = clean(req.query.from);
    const to = clean(req.query.to);
    const granularity = ["day", "week", "month"].includes(req.query.granularity)
      ? req.query.granularity
      : "month";

    if ((from && !isIsoDate(from)) || (to && !isIsoDate(to))) {
      return res.status(400).json({ message: "Dates must use YYYY-MM-DD format" });
    }
    if (from && to && from > to) {
      return res.status(400).json({ message: "The from date must be before the to date" });
    }

    const where = [];
    const params = [];
    if (officeId) {
      where.push("r.office_id = ?");
      params.push(officeId);
    }
    if (serviceId) {
      where.push("r.service_id = ?");
      params.push(serviceId);
    }
    if (division) {
      where.push("o.division = ?");
      params.push(division);
    }
    if (district) {
      where.push("o.district = ?");
      params.push(district);
    }
    if (upazila) {
      where.push("o.upazila = ?");
      params.push(upazila);
    }
    if (from) {
      where.push("r.created_at >= ?");
      params.push(`${from} 00:00:00`);
    }
    if (to) {
      where.push("r.created_at < ?");
      params.push(`${to} 23:59:59`);
    }
    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [summaryRows] = await pool.query(
      `SELECT COUNT(*) AS total,
              SUM(r.status = 'Pending') AS pending,
              SUM(r.status = 'Approved') AS approved,
              SUM(r.status = 'Rejected') AS rejected,
              SUM(r.status = 'Flagged') AS flagged,
              ROUND(AVG(r.amount_paid), 2) AS average_paid,
              ROUND(AVG(r.waiting_days), 1) AS average_wait,
              ROUND(AVG(r.visit_count), 1) AS average_visits,
              SUM(r.visit_count > 1) AS repeated_visit_reports
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       ${whereSql}`,
      params
    );
    const [officeRows] = await pool.query(
      `SELECT o.id, o.name, o.division, o.district, o.upazila, COUNT(*) AS report_count,
              SUM(r.status = 'Approved') AS approved_count
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       ${whereSql}
       GROUP BY o.id, o.name, o.division, o.district, o.upazila
       ORDER BY report_count DESC, o.name
       LIMIT 100`,
      params
    );
    const [serviceRows] = await pool.query(
      `SELECT s.id, s.name, o.id AS office_id, o.name AS office_name,
              COUNT(*) AS report_count, SUM(r.status = 'Approved') AS approved_count
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       ${whereSql}
       GROUP BY s.id, s.name, o.id, o.name
       ORDER BY report_count DESC, s.name
       LIMIT 100`,
      params
    );
    const [locationRows] = await pool.query(
      `SELECT o.division, o.district, COALESCE(o.upazila, '') AS upazila,
              COUNT(*) AS report_count, SUM(r.status = 'Approved') AS approved_count
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       ${whereSql}
       GROUP BY o.division, o.district, o.upazila
       ORDER BY report_count DESC, o.division, o.district, o.upazila
       LIMIT 100`,
      params
    );
    const trendFormat = granularity === "day"
      ? "%Y-%m-%d"
      : granularity === "week"
        ? "%Y-%u"
        : "%Y-%m";
    const [trendRows] = await pool.query(
      `SELECT DATE_FORMAT(r.created_at, ?) AS period, COUNT(*) AS report_count,
              SUM(r.status = 'Approved') AS approved_count,
              ROUND(AVG(r.amount_paid), 2) AS average_paid,
              ROUND(AVG(r.waiting_days), 1) AS average_wait
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       ${whereSql}
       GROUP BY period
       ORDER BY period`,
      [trendFormat, ...params]
    );
    const [officeFilter, serviceFilter, locationFilter] = await Promise.all([
      pool.query("SELECT id, name, division, district, upazila FROM offices WHERE is_active = 1 ORDER BY name LIMIT 300"),
      pool.query("SELECT id, name, office_id FROM services WHERE is_active = 1 ORDER BY name LIMIT 300"),
      pool.query("SELECT division, district, upazila FROM offices WHERE is_active = 1 GROUP BY division, district, upazila ORDER BY division, district, upazila"),
    ]);

    const summary = summaryRows[0];
    res.json({
      filters: {
        offices: officeFilter[0],
        services: serviceFilter[0],
        locations: locationFilter[0],
      },
      summary: {
        total: Number(summary.total),
        pending: Number(summary.pending || 0),
        approved: Number(summary.approved || 0),
        rejected: Number(summary.rejected || 0),
        flagged: Number(summary.flagged || 0),
        average_paid: summary.average_paid === null ? null : Number(summary.average_paid),
        average_wait: summary.average_wait === null ? null : Number(summary.average_wait),
        average_visits: summary.average_visits === null ? null : Number(summary.average_visits),
        repeated_visit_reports: Number(summary.repeated_visit_reports || 0),
      },
      by_office: officeRows.map((r) => ({ ...r, report_count: Number(r.report_count), approved_count: Number(r.approved_count || 0) })),
      by_service: serviceRows.map((r) => ({ ...r, report_count: Number(r.report_count), approved_count: Number(r.approved_count || 0) })),
      by_location: locationRows.map((r) => ({ ...r, report_count: Number(r.report_count), approved_count: Number(r.approved_count || 0) })),
      trend: trendRows.map((r) => ({
        period: r.period,
        report_count: Number(r.report_count),
        approved_count: Number(r.approved_count || 0),
        average_paid: r.average_paid === null ? null : Number(r.average_paid),
        average_wait: r.average_wait === null ? null : Number(r.average_wait),
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function listReportsForReview(req, res, next) {
  try {
    const flaggedOnly = req.query.flagged_only === "true";
    const status = clean(req.query.status || "Pending");
    if (!flaggedOnly && !REPORT_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid report status" });
    }

    const where = flaggedOnly
      ? "EXISTS (SELECT 1 FROM report_flags f WHERE f.report_id = r.id AND f.status = 'Pending')"
      : "r.status = ?";
    const params = flaggedOnly ? [] : [status];
    const [reports] = await pool.query(
      `SELECT r.id, r.amount_paid, r.waiting_days, r.visit_count, r.description, r.status, r.created_at,
              r.verification_score, r.evidence_score, r.completeness_score, r.user_information_score,
              o.id AS office_id, o.name AS office_name, s.id AS service_id, s.name AS service_name,
              (SELECT COUNT(*) FROM report_flags f WHERE f.report_id = r.id AND f.status = 'Pending') AS pending_flag_count
       FROM reports r
       JOIN offices o ON o.id = r.office_id
       JOIN services s ON s.id = r.service_id
       WHERE ${where}
       ORDER BY r.created_at ASC, r.id ASC
       LIMIT 200`,
      params
    );

    const ids = reports.map((r) => r.id);
    let flags = [];
    let evidence = [];
    if (ids.length) {
      [flags] = await pool.query(
        `SELECT id, report_id, reason, details, created_at
         FROM report_flags
         WHERE status = 'Pending' AND report_id IN (?)
         ORDER BY created_at ASC`,
        [ids]
      );
      [evidence] = await pool.query(
        "SELECT id, report_id FROM report_evidence WHERE report_id IN (?) ORDER BY id",
        [ids]
      );
    }
    const flagsByReport = new Map();
    for (const flag of flags) {
      const current = flagsByReport.get(flag.report_id) || [];
      current.push(flag);
      flagsByReport.set(flag.report_id, current);
    }
    const evidenceByReport = new Map();
    for (const photo of evidence) {
      const current = evidenceByReport.get(photo.report_id) || [];
      current.push({ id: photo.id });
      evidenceByReport.set(photo.report_id, current);
    }

    res.json({
      reports: reports.map((r) => {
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
          pending_flag_count: Number(r.pending_flag_count),
          flags: flagsByReport.get(r.id) || [],
          evidence: photos,
          ...verification,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

async function updateReportStatus(req, res, next) {
  let conn;
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid report id" });
    const status = clean(req.body?.status);
    if (!REPORT_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Select a valid report status" });
    }

    conn = await pool.getConnection();
    await conn.beginTransaction();
    const [found] = await conn.query("SELECT id FROM reports WHERE id = ? FOR UPDATE", [id]);
    if (!found.length) {
      await conn.rollback();
      return res.status(404).json({ message: "Report not found" });
    }
    await conn.query("UPDATE reports SET status = ? WHERE id = ?", [status, id]);

    if (status === "Approved" || status === "Rejected" || status === "Flagged") {
      const flagStatus = status === "Approved" ? "Dismissed" : "Reviewed";
      await conn.query(
        "UPDATE report_flags SET status = ? WHERE report_id = ? AND status = 'Pending'",
        [flagStatus, id]
      );
    }
    await conn.commit();
    res.json({ message: "Report status updated" });
  } catch (err) {
    if (conn) await conn.rollback();
    next(err);
  } finally {
    if (conn) conn.release();
  }
}

async function removeReport(req, res, next) {
  try {
    const id = toId(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid report id" });
    const [evidence] = await pool.query(
      "SELECT file_name FROM report_evidence WHERE report_id = ?",
      [id]
    );
    const [result] = await pool.query("DELETE FROM reports WHERE id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Report not found" });
    for (const photo of evidence) {
      try {
        await fs.promises.unlink(path.join(EVIDENCE_DIR, path.basename(photo.file_name)));
      } catch (err) {
        if (err.code !== "ENOENT") return next(err);
      }
    }
    res.json({ message: "Report and its moderation flags removed" });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listOffices,
  getOffice,
  createOffice,
  updateOffice,
  setOfficeActive,
  createService,
  updateService,
  setServiceActive,
  reportStatistics,
  listReportsForReview,
  updateReportStatus,
  removeReport,
};