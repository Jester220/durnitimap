// Plain (no AI) answers and UI helpers, built only from real values. Markdown-lite: **bold** and "- " lists.
const L = {
  en: {
    fee: "Official fee", time: "Processing time", docs: "Required documents", days: "days", addr: "Address", contact: "Contact",
    note: "Source note", notSet: "not provided", mapFound: "Found on OpenStreetMap", nearest: "Nearest offices to you",
    away: "km away", reported: "Reported by users", reportedAvg: "average paid", reportsWord: "approved reports",
    reportedNote: "personal experiences, not verified facts", tooFew: "Not enough approved reports yet", of: "of",
    hoursHow: "Opening hours and step-by-step procedures are not stored in DurnitiMap yet. Please confirm with the office.",
    notInDb: (n) => `I do not have official information for \"${n}\" in DurnitiMap yet.`,
    footer: "Official information can change. Please confirm with the office before you go.",
    osmNote: "Map data is from OpenStreetMap and may be incomplete.",
    greet: "Hello! I am the DurnitiMap Assistant. Ask me about official fees, required documents, processing times, office addresses, or the nearest office.",
    notFound: "I could not find that in DurnitiMap. Try the service name (for example \"passport\" or \"driving license\"), or ask for an office location.",
    faqReport: "To share your experience, log in and open \"Submit Report\". Reports are anonymous to the public, start as Pending, and appear only after review. I can only answer questions about official office information.",
    help: "I can answer: official fee, required documents, processing time, office address and map, nearest office, and what users reported. Example: \"passport fee\" or \"nearest land office\".",
    needLocation: "To find the nearest office I need your location. Tap \"Near me\" below and allow location access. Your position is used only for this search and is not stored.",
    noNearby: "I could not find offices with map coordinates near you yet.",
    s: { docs: "Required documents", time: "Processing time", fee: "Official fee", where: "Where is it?", reports: "What did users report?" },
  },
  bn: {
    fee: "সরকারি ফি", time: "প্রক্রিয়াকরণের সময়", docs: "প্রয়োজনীয় কাগজপত্র", days: "দিন", addr: "ঠিকানা", contact: "যোগাযোগ",
    note: "তথ্যসূত্র", notSet: "দেওয়া নেই", mapFound: "OpenStreetMap-এ পাওয়া গেছে", nearest: "আপনার সবচেয়ে কাছের অফিস",
    away: "কিমি দূরে", reported: "ব্যবহারকারীদের রিপোর্ট", reportedAvg: "গড় খরচ", reportsWord: "অনুমোদিত রিপোর্ট",
    reportedNote: "ব্যক্তিগত অভিজ্ঞতা, যাচাইকৃত তথ্য নয়", tooFew: "এখনো পর্যাপ্ত অনুমোদিত রিপোর্ট নেই", of: "/",
    hoursHow: "অফিস খোলার সময় ও ধাপে ধাপে প্রক্রিয়া এখনো DurnitiMap-এ নেই। অনুগ্রহ করে অফিসে নিশ্চিত হয়ে নিন।",
    notInDb: (n) => `\"${n}\"-এর সরকারি তথ্য এখনো DurnitiMap-এ নেই।`,
    footer: "সরকারি তথ্য পরিবর্তন হতে পারে। যাওয়ার আগে অনুগ্রহ করে অফিসে নিশ্চিত হয়ে নিন।",
    osmNote: "মানচিত্রের তথ্য OpenStreetMap থেকে নেওয়া, সম্পূর্ণ নাও হতে পারে।",
    greet: "আসসালামু আলাইকুম! আমি DurnitiMap সহকারী। সরকারি ফি, কাগজপত্র, সময়, অফিসের ঠিকানা বা কাছের অফিস সম্পর্কে জিজ্ঞাসা করুন।",
    notFound: "DurnitiMap-এ আমি এটি খুঁজে পাইনি। সেবার নাম লিখে দেখুন (যেমন \"পাসপোর্ট\") অথবা অফিসের অবস্থান জিজ্ঞাসা করুন।",
    faqReport: "আপনার অভিজ্ঞতা জানাতে লগইন করে \"Submit Report\" খুলুন। রিপোর্ট সাধারণ মানুষের কাছে বেনামী থাকে, প্রথমে Pending থাকে এবং যাচাইয়ের পর প্রকাশিত হয়। আমি শুধু অফিসের সরকারি তথ্য নিয়ে উত্তর দিতে পারি।",
    help: "আমি বলতে পারি: সরকারি ফি, কাগজপত্র, সময়, অফিসের ঠিকানা ও ম্যাপ, কাছের অফিস এবং ব্যবহারকারীরা কী রিপোর্ট করেছেন। যেমন: \"পাসপোর্ট ফি\"।",
    needLocation: "কাছের অফিস খুঁজতে আপনার অবস্থান লাগবে। নিচে \"আমার কাছে\" চাপুন এবং অনুমতি দিন। অবস্থান শুধু এই খোঁজের জন্য ব্যবহার হয়, জমা থাকে না।",
    noNearby: "আপনার কাছে ম্যাপ-অবস্থানসহ কোনো অফিস এখনো পাইনি।",
    s: { docs: "প্রয়োজনীয় কাগজপত্র", time: "প্রক্রিয়াকরণের সময়", fee: "সরকারি ফি", where: "ঠিকানা কোথায়?", reports: "ব্যবহারকারীরা কী রিপোর্ট করেছেন?" },
  },
};
const lang = (isBn) => (isBn ? L.bn : L.en);
const money = (n) => `৳ ${Number(n).toLocaleString("en-US")}`;

function place(r) {
  const parts = [];
  for (const p of [r.address, r.upazila, r.district, r.division]) {
    if (!p) continue;
    if (!parts.join(", ").toLowerCase().includes(String(p).toLowerCase())) parts.push(p);
  }
  return parts.join(", ");
}

function smallTalk(text, isBn) {
  const t = text.trim().toLowerCase();
  if (t.length >= 40) return null;
  if (/^(help)\b/.test(t) || /^সাহায্য/.test(t)) return lang(isBn).help;
  if (/^(hi|hello|hey|salam|assalamu\w*)\b/.test(t) || /^(হ্যালো|হাই|সালাম|আসসালামু)/.test(t)) return lang(isBn).greet;
  return null;
}

function faq(text, isBn) {
  return /\b(report|anonymous|anonymously|identity)\b|রিপোর্ট|বেনামী|পরিচয়/i.test(text) ? lang(isBn).faqReport : null;
}

const notFound = (isBn, unknown = []) => (unknown.length ? `${lang(isBn).notInDb(unknown.join(" "))}\n\n${lang(isBn).notFound}` : lang(isBn).notFound);
const needLocation = (isBn) => lang(isBn).needLocation;

function statsLine(st, l) {
  if (!st) return null;
  if (!st.enough) return `${l.reported}: ${l.tooFew} (${st.reports} ${l.of} ${st.needed})`;
  return `${l.reported}: ${l.reportedAvg} ${money(st.avg_amount_paid)}, ${st.avg_waiting_days} ${l.days} (${st.reports} ${l.reportsWord}; ${l.reportedNote})`;
}

function describe(r, intent, stats, isBn) {
  const l = lang(isBn);
  const all = intent.size === 0 || [...intent].every((i) => ["list", "nearest"].includes(i));
  const lines = [`**${r.service_name}** - ${r.office_name}`];
  if (all || intent.has("fee")) lines.push(`- ${l.fee}: ${r.official_fee === null ? l.notSet : `**${money(r.official_fee)}**`}`);
  if (all || intent.has("time")) lines.push(`- ${l.time}: ${r.processing_days === null ? l.notSet : `**${r.processing_days} ${l.days}**`}`);
  if (all || intent.has("docs")) {
    lines.push(`- ${l.docs}:${r.docs.length ? "" : ` ${l.notSet}`}`);
    r.docs.forEach((d) => lines.push(`  - ${d}`));
  }
  if (intent.has("where") || intent.has("contact")) {
    lines.push(`- ${l.addr}: ${place(r) || l.notSet}`);
    lines.push(`- ${l.contact}: ${r.contact_info || l.notSet}`);
  }
  if (intent.has("reports")) {
    const s = statsLine(stats[r.service_id], l);
    if (s) lines.push(`- ${s}`);
  }
  if (r.source_note) lines.push(`- ${l.note}: ${r.source_note}`);
  return lines.join("\n");
}

function buildBasicAnswer({ results, intent, stats, places, nearest, unknown = [], isBn }) {
  const l = lang(isBn);
  const out = [];
  if (unknown.length && !results.length) out.push(l.notInDb(unknown.join(" ")));
  if (nearest.length) {
    out.push(`**${l.nearest}**\n` + nearest.map((o) => `- **${o.office_name}** - ${o.distance_km} ${l.away}${o.address ? `, ${o.address}` : ""}`).join("\n"));
  }
  for (const r of results) out.push(describe(r, intent, stats, isBn));
  if (results.length && (intent.has("hours") || intent.has("how"))) out.push(l.hoursHow);
  if (places.length) {
    out.push(`**${l.mapFound}**\n` + places.map((p) => `- **${p.name}** - ${p.address}`).join("\n") + `\n${l.osmNote}`);
  }
  out.push(l.footer);
  return out.join("\n\n");
}

function suggestions({ results, intent, places, nearest, isBn }) {
  const l = lang(isBn);
  const first = results[0];
  const out = [];
  if (first) {
    const name = first.service_name;
    const asked = (k) => intent.has(k) && intent.size === 1;
    const pool = [["docs", l.s.docs], ["time", l.s.time], ["fee", l.s.fee], ["where", l.s.where], ["reports", l.s.reports]];
    for (const [k, label] of pool) if (!intent.has(k) || (intent.size > 1 && !asked(k))) out.push(`${name} - ${label}`);
    out.splice(3);
  } else if (places.length || nearest.length) {
    out.push(isBn ? "আমার কাছের অফিস" : "Nearest office to me");
  } else {
    out.push(...(isBn ? ["পাসপোর্ট ফি কত?", "নামজারির কাগজপত্র", "আমার কাছের অফিস"] : ["What is the passport fee?", "Documents for land mutation", "Nearest office to me"]));
  }
  return out;
}

function toService(r) {
  const hasGeo = r.latitude !== null && r.latitude !== undefined && r.longitude !== null && r.longitude !== undefined;
  return {
    service_id: r.service_id,
    service_name: r.service_name,
    office_id: r.office_id,
    office_name: r.office_name,
    address: place(r),
    contact_info: r.contact_info,
    official_fee: r.official_fee === null ? null : Number(r.official_fee),
    processing_days: r.processing_days,
    required_documents: r.docs,
    source_note: r.source_note,
    latitude: hasGeo ? Number(r.latitude) : null,
    longitude: hasGeo ? Number(r.longitude) : null,
  };
}

module.exports = { smallTalk, faq, notFound, needLocation, buildBasicAnswer, suggestions, toService, lang, place };
