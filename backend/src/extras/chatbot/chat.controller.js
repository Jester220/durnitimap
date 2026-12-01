const { loadCatalog, search, detectIntent, placeQuery, unknownPlaces } = require("./retrieval");
const answers = require("./answers");
const llm = require("./llm");
const { searchPlaces, placesEnabled } = require("./places");
const { nearestOffices } = require("./nearest");
const { approvedStats } = require("./stats");

function cleanHistory(h) {
  if (!Array.isArray(h)) return [];
  return h
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-8)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 800) }));
}

function cleanLocation(l) {
  const lat = Number(l?.lat);
  const lng = Number(l?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

const cleanIds = (a) => (Array.isArray(a) ? a.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 3) : []);

// POST /api/chat   body: { message, history?, last_service_ids?, location?: {lat, lng} }
async function chat(req, res, next) {
  try {
    const message = String(req.body?.message ?? "").trim();
    if (!message) return res.status(400).json({ message: "Please type a question" });
    if (message.length > 500) return res.status(400).json({ message: "Please keep the question under 500 characters" });

    const history = cleanHistory(req.body?.history);
    const lastIds = cleanIds(req.body?.last_service_ids);
    const location = cleanLocation(req.body?.location); // used for this request only, never stored
    const isBn = /[\u0980-\u09FF]/.test(message);
    const base = { services: [], places: [], nearest: [], stats: {}, web: [], suggestions: [], mode: "basic", ask_location: false };

    const talk = answers.smallTalk(message, isBn);
    if (talk) return res.json({ ...base, reply: talk, suggestions: answers.suggestions({ results: [], intent: new Set(), places: [], nearest: [], isBn }) });

    const catalog = await loadCatalog();
    const intent = detectIntent(message);

    // nearest office (needs the user's location)
    let nearest = [];
    if (intent.has("nearest")) {
      if (!location) return res.json({ ...base, reply: answers.needLocation(isBn), ask_location: true });
      nearest = nearestOffices(catalog, location, message);
      if (!nearest.length) return res.json({ ...base, reply: answers.lang(isBn).noNearby });
    }

    // official services from our database
    let results = intent.has("nearest") ? [] : search(catalog, message);
    if (!results.length && !intent.has("nearest")) {
      if (lastIds.length && intent.size > 0) results = catalog.filter((r) => lastIds.includes(r.service_id));
      if (!results.length) {
        const prev = [...history].reverse().find((m) => m.role === "user");
        if (prev) results = search(catalog, `${prev.content} ${message}`);
      }
    }

    // the user named a place we do not know (e.g. "Tangail"): do not answer with another place's data
    const unknown = unknownPlaces(catalog, message);
    if (unknown.length) results = [];

    // user-reported statistics (approved reports only)
    const stats = intent.has("reports") && results.length ? await approvedStats(results.map((r) => r.service_id)) : {};

    // places that are not in our database (OpenStreetMap)
    let places = [];
    // only look at the map when the question is really about a place: "where ..." or a bare office name
    const otherIntent = ["fee", "time", "docs", "reports", "how", "hours", "contact"].some((i) => intent.has(i));
    const wantsPlace = !intent.has("nearest") && placesEnabled() && (intent.has("where") || (results.length === 0 && !otherIntent));
    const looksLikeOffice = /office|upazila|thana|union|ward|court|registry|passport|bank|municipal|city corporation|অফিস|উপজেলা|থানা|ইউনিয়ন|আদালত|সিটি/i.test(message) || intent.has("where");
    if (wantsPlace && looksLikeOffice) {
      const q = results.length ? `${results[0].office_name} ${results[0].district || ""}`.trim() : placeQuery(message);
      const hasCoords = results.length && results[0].latitude !== null && results[0].latitude !== undefined;
      if (q && !hasCoords) {
        try {
          places = await searchPlaces(q);
        } catch (err) {
          console.warn("Place search unavailable:", err.message);
        }
      }
    }

    const nothing = !results.length && !places.length && !nearest.length;
    const allowWeb = llm.webEnabled() && !nearest.length && (nothing || intent.has("hours") || intent.has("how") || intent.has("contact") || (!results.length && !places.length));
    if (nothing && !allowWeb) {
      return res.json({ ...base, reply: answers.faq(message, isBn) || answers.notFound(isBn, unknown), suggestions: answers.suggestions({ results: [], intent, places: [], nearest: [], isBn }) });
    }

    const services = results.map(answers.toService);
    let reply = null;
    let mode = "basic";
    let web = [];
    if (llm.aiEnabled()) {
      try {
        const facts = {
          database_services: results.map((r) => ({
            service: r.service_name, service_bn: r.service_name_bn, office: r.office_name, office_bn: r.office_name_bn,
            address: answers.place(r), contact: r.contact_info, official_fee_bdt: r.official_fee === null ? null : Number(r.official_fee),
            processing_days: r.processing_days, required_documents: r.docs, source_note: r.source_note,
          })),
          user_reports: Object.fromEntries(Object.entries(stats).map(([id, s]) => [results.find((r) => r.service_id === Number(id))?.service_name || id, s])),
          places_from_openstreetmap: places.map((p) => ({ name: p.name, address: p.address, kind: p.kind })),
          nearest_offices: nearest.map((o) => ({ office: o.office_name, distance_km: o.distance_km, address: o.address, contact: o.contact_info })),
        };
        const ai = await llm.ask({ message, history, facts, allowWeb });
        reply = ai.text;
        web = ai.web;
        mode = ai.usedWeb ? "ai+web" : "ai";
      } catch (err) {
        console.warn("Chatbot AI unavailable, using the plain answer:", err.message);
      }
    }
    if (!reply) {
      if (nothing) return res.json({ ...base, reply: answers.faq(message, isBn) || answers.notFound(isBn, unknown) });
      reply = answers.buildBasicAnswer({ results, intent, stats, places, nearest, unknown, isBn });
    }

    res.json({
      reply,
      mode,
      services,
      places,
      nearest,
      stats,
      web,
      ask_location: false,
      suggestions: answers.suggestions({ results, intent, places, nearest, isBn }),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { chat };
