// Finds places (offices, towns) that are NOT in our database, using OpenStreetMap Nominatim (free, no key).
// Nominatim rules we follow: identify the app in User-Agent, max 1 request/second, cache results, no bulk use.
const URL_BASE = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org/search";
const DELAY_MS = Number(process.env.CHATBOT_PLACES_DELAY_MS ?? 1100);
const enabled = () => process.env.CHATBOT_PLACES !== "off";

const cache = new Map(); // query -> { at, places }
let lastCall = 0;
let chain = Promise.resolve();

const links = (lat, lon) => ({
  osm_url: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`,
  google_url: `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`,
  directions_url: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`,
  embed_url: `https://www.openstreetmap.org/export/embed.html?bbox=${(lon - 0.006).toFixed(5)}%2C${(lat - 0.004).toFixed(5)}%2C${(+lon + 0.006).toFixed(5)}%2C${(+lat + 0.004).toFixed(5)}&layer=mapnik&marker=${lat}%2C${lon}`,
});

function shape(item) {
  const lat = Number(item.lat);
  const lon = Number(item.lon);
  const full = String(item.display_name || "");
  return {
    name: item.name || full.split(",")[0],
    address: full,
    kind: [item.category, item.type].filter(Boolean).join(" / "),
    latitude: lat,
    longitude: lon,
    ...links(lat, lon),
  };
}

// one request at a time, at least DELAY_MS apart
function throttled(fn) {
  const run = chain.then(async () => {
    const wait = lastCall + DELAY_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  chain = run.catch(() => {});
  return run;
}

async function searchPlaces(query) {
  const q = String(query || "").trim();
  if (!enabled() || q.length < 3) return [];
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 24 * 3600 * 1000) return hit.places;

  const places = await throttled(async () => {
    const url = new URL(URL_BASE);
    url.search = new URLSearchParams({ q, format: "jsonv2", addressdetails: "0", limit: "3", countrycodes: "bd" }).toString();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": `DurnitiMap/1.0 (student project; ${process.env.CHATBOT_CONTACT || "no-contact-set"})`,
          "Accept-Language": "en,bn",
        },
      });
      if (!res.ok) throw new Error(`OpenStreetMap answered ${res.status}`);
      const data = await res.json();
      return Array.isArray(data) ? data.filter((d) => Number.isFinite(Number(d.lat)) && Number.isFinite(Number(d.lon))).map(shape) : [];
    } finally {
      clearTimeout(timer);
    }
  });
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), places });
  return places;
}

module.exports = { searchPlaces, placesEnabled: enabled, mapLinks: links };
