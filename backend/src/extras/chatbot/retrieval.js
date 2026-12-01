// Finds the services/offices that match a question, using the real database (active offices and services only).
const pool = require("../../config/db");

const TOKEN_RE = /[\p{L}\p{M}\p{N}]+/gu;
const tokenize = (t) => (String(t || "").toLowerCase().match(TOKEN_RE) || []);

// words that say WHAT the user wants, not WHICH service (English, Banglish, Bangla)
const STOP = new Set(
  ("the is are was what whats how much many for of to in at on a an and or me my i you do does did need needed get want tell about please can could " +
    "which where when who with from this that it its there be been have has fee fees cost costs price charge charges document documents paper papers " +
    "required requirement requirements time long days day duration office offices service services info information details address " +
    "people pay paid more than official extra really actually normally usually users user reported report reports experience experiences real overcharge overcharged overcharging bribe transparent transparency harassment delay delays trust apply renew application procedure process steps hours opening open near nearest closest nearby me kache kachakachi er ki kto koto kotodin kothay kon ta ke hobe ei jonno bolo bolun amar ache lagbe lage taka din dino kagoj kagojpotro " +
    "কি কী কত এর জন্য আমার কোথায় লাগবে লাগে টাকা দিন সময় কাগজ কাগজপত্র ফি অফিস ঠিকানা কোন কোনো আছে হবে এই তথ্য কাছে কাছের নিকটতম আশেপাশে").split(" ")
);

const SYN = {
  pasport: ["passport"], পাসপোর্ট: ["passport"], namjari: ["mutation"], নামজারি: ["mutation", "namjari"], mutation: ["namjari"],
  licence: ["license"], license: ["licence"], লাইসেন্স: ["license", "licence"], ড্রাইভিং: ["driving"], dl: ["driving", "license"],
  জন্ম: ["birth"], নিবন্ধন: ["registration"], tax: ["কর"], কর: ["tax"], ভূমি: ["land"], জমি: ["land"], জমির: ["land"],
};

// structural words: they describe a kind of office, not WHICH office (so they cannot decide a match alone)
const GENERIC = new Set(
  ("upazila thana district division union city corporation sadar office land registry court municipality pourashava ward " +
    "জেলা উপজেলা থানা সদর অফিস ইউনিয়ন সিটি কর্পোরেশন পৌরসভা").split(" ")
);
const PREP = new Set(["in", "at", "of", "near", "from", "to", "for"]);

function prepare(r) {
  const set = (...xs) => new Set(xs.flatMap(tokenize));
  return {
    ...r,
    docs: r.required_documents ? String(r.required_documents).split("\n").map((d) => d.trim()).filter(Boolean) : [],
    t_service: set(r.service_name, r.service_name_bn),
    t_office: set(r.office_name, r.office_name_bn),
    t_place: set(r.type, r.division, r.district, r.upazila),
    t_desc: set(r.description),
  };
}

let cache = { at: 0, rows: [] };
const CATALOG_SQL = (cols) => `SELECT s.id AS service_id, s.name AS service_name, s.name_bn AS service_name_bn, s.description,
            o.id AS office_id, o.name AS office_name, o.name_bn AS office_name_bn, o.type, o.division, o.district, o.upazila,
            o.address, o.contact_info, ${cols}
            i.official_fee, i.processing_days, i.required_documents, i.source_note, i.updated_at
     FROM services s
     JOIN offices o ON o.id = s.office_id AND o.is_active = 1
     LEFT JOIN service_info i ON i.service_id = s.id
     WHERE s.is_active = 1
     LIMIT 2000`;

async function loadCatalog() {
  if (Date.now() - cache.at < 30000) return cache.rows;
  let rows;
  try {
    [rows] = await pool.query(CATALOG_SQL("o.latitude, o.longitude,"));
  } catch (err) {
    if (err.code !== "ER_BAD_FIELD_ERROR") throw err;
    [rows] = await pool.query(CATALOG_SQL("NULL AS latitude, NULL AS longitude,"));
  }
  cache = { at: Date.now(), rows: rows.map(prepare) };
  return cache.rows;
}

const hit = (q, set) => {
  if (set.has(q)) return true;
  for (const t of set) {
    if ((q.length >= 4 && t.startsWith(q)) || (t.length >= 4 && q.startsWith(t))) return true;
  }
  return false;
};

function queryTokens(text) {
  const base = tokenize(text).filter((t) => !STOP.has(t) && t.length > 1);
  const out = new Set(base);
  for (const t of base) (SYN[t] || []).forEach((s) => out.add(s));
  return [...out];
}

const vocabCache = new WeakMap();
function vocab(catalog) {
  if (!vocabCache.has(catalog)) {
    const v = new Set();
    for (const r of catalog) for (const set of [r.t_service, r.t_office, r.t_place, r.t_desc]) set.forEach((t) => v.add(t));
    vocabCache.set(catalog, v);
  }
  return vocabCache.get(catalog);
}

// Place names the user mentions that do not exist anywhere in our data (for example "tangail" when we only know Dhaka).
function unknownPlaces(catalog, text) {
  const toks = tokenize(text);
  const v = vocab(catalog);
  const out = [];
  toks.forEach((t, i) => {
    if (STOP.has(t) || GENERIC.has(t) || PREP.has(t) || t.length < 3 || /^\d+$/.test(t)) return;
    const variants = [t, ...(SYN[t] || [])];
    if (variants.some((x) => hit(x, v))) return;
    const placeLike = PREP.has(toks[i - 1]) || GENERIC.has(toks[i - 1]) || GENERIC.has(toks[i + 1]);
    if (placeLike && !out.includes(t)) out.push(t);
  });
  return out;
}

// returns up to 3 best services (or the services of one matching office)
function search(catalog, text) {
  const tokens = queryTokens(text);
  if (tokens.length === 0) return [];
  const scored = catalog
    .map((r) => {
      let score = 0;
      for (const q of tokens) {
        if (hit(q, r.t_service)) score += 4;
        if (hit(q, r.t_office)) score += 3;
        if (hit(q, r.t_place)) score += 1.5;
        if (hit(q, r.t_desc)) score += 1;
      }
      return { r, score };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score);
  if (scored.length === 0) return [];
  // precision check: most of the distinctive words the user typed must really appear in the best match
  const distinct = tokenize(text).filter((t) => !STOP.has(t) && !GENERIC.has(t) && t.length > 1);
  if (distinct.length) {
    const best = scored[0].r;
    const sets = [best.t_service, best.t_office, best.t_place, best.t_desc];
    const covered = distinct.filter((t) => [t, ...(SYN[t] || [])].some((x) => sets.some((set) => hit(x, set)))).length;
    if (covered / distinct.length < 0.5) return [];
  }
  const top = scored[0].score;
  return scored.filter((x) => x.score >= top * 0.6).slice(0, 3).map((x) => x.r);
}

function detectIntent(text) {
  const t = String(text).toLowerCase();
  const has = (re) => re.test(t);
  const intent = new Set();
  if (has(/\b(fee|fees|cost|price|charge|taka|how much|koto taka|kto taka)\b|টাকা|ফি|খরচ|কত টাকা/)) intent.add("fee");
  if (has(/\b(time|long|days?|duration|processing|wait|din|dino|kotodin)\b|সময়|দিন|কতদিন|কত দিন/)) intent.add("time");
  if (has(/\b(documents?|papers?|required|requirements?|checklist|kagoj|kagojpotro)\b|কাগজ|ডকুমেন্ট|প্রয়োজনীয়/)) intent.add("docs");
  if (has(/\b(where|address|location|located|kothay|map|direction)\b|ঠিকানা|কোথায়|লোকেশন|ম্যাপ/)) intent.add("where");
  if (has(/\b(phone|contact|email|hotline|call|number)\b|যোগাযোগ|ফোন|মোবাইল|নম্বর/)) intent.add("contact");
  if (has(/\b(near me|nearest|closest|nearby|near by)\b|কাছে|নিকটতম|কাছের|আশেপাশে/)) intent.add("nearest");
  if (has(/\b(pay more|pay extra|extra|more than|overcharg\w*|bribe|extra money|real cost|actually pay|paid|experience\w*|reported|transparen\w*|harass\w*|delay\w*|trust)\b|ঘুষ|অতিরিক্ত|অভিজ্ঞতা|স্বচ্ছ|হয়রানি/)) intent.add("reports");
  if (has(/\b(hours|opening|open|closed|closing|holiday|working time|schedule)\b|খোলা|বন্ধ|সময়সূচি|ছুটি/)) intent.add("hours");
  if (has(/\b(how to|how do|procedure|process|steps?|apply|application|renew|kibhabe)\b|কিভাবে|কীভাবে|প্রক্রিয়া|আবেদন/)) intent.add("how");
  if (has(/\b(services?|offer|offers)\b|সেবা/) && has(/\b(what|which|list|all)\b|কী কী|কোন কোন/)) intent.add("list");
  return intent;
}

// words that make a good place search ("Savar Upazila Land Office") - drops question words only
const PLACE_STOP = new Set(
  ("where is are the a an of in at on me my i you please tell find show give address location located map direction directions how to get go " +
    "what whats which can could do does for and or it its there this that near nearest kothay ki kon er ta ke ache " +
    "কোথায় কি কী কোন এর ঠিকানা আছে").split(" ")
);
function placeQuery(text) {
  const parts = tokenize(text).filter((t) => !PLACE_STOP.has(t) && t.length > 1);
  return parts.length ? parts.join(" ").slice(0, 120) : "";
}

module.exports = { loadCatalog, search, unknownPlaces, detectIntent, tokenize, queryTokens, hit, placeQuery };
