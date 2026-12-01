// Small in-memory limit so nobody can spam the chatbot (and the AI bill).
const WINDOW_MS = 10 * 60 * 1000;
const MAX = Number(process.env.CHATBOT_RATE_LIMIT) || 20;
const hits = new Map();

module.exports = function chatRateLimit(req, res, next) {
  const now = Date.now();
  const key = req.ip || "unknown";
  let e = hits.get(key);
  if (!e || e.reset < now) {
    e = { count: 0, reset: now + WINDOW_MS };
    hits.set(key, e);
  }
  e.count++;
  if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  if (e.count > MAX) {
    return res.status(429).json({ message: "Too many questions. Please wait a few minutes and try again." });
  }
  next();
};
