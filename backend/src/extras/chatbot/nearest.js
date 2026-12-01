// "Nearest office": straight-line distance from the user's location to offices that have coordinates.
const { queryTokens, hit } = require("./retrieval");

const rad = (d) => (d * Math.PI) / 180;
function distanceKm(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function nearestOffices(catalog, loc, text, n = 3) {
  const offices = new Map();
  for (const r of catalog) {
    if (r.latitude === null || r.longitude === null) continue;
    let o = offices.get(r.office_id);
    if (!o) {
      o = { office_id: r.office_id, office_name: r.office_name, type: r.type, address: r.address, district: r.district, division: r.division,
        contact_info: r.contact_info, latitude: Number(r.latitude), longitude: Number(r.longitude), services: [], t: new Set() };
      o.distance_km = Math.round(distanceKm(loc, { lat: o.latitude, lng: o.longitude }) * 10) / 10;
      offices.set(r.office_id, o);
    }
    o.services.push(r.service_name);
    [...r.t_service, ...r.t_office, ...r.t_place].forEach((t) => o.t.add(t));
  }
  let list = [...offices.values()];
  const tokens = queryTokens(text);
  if (tokens.length) {
    const narrowed = list.filter((o) => tokens.some((q) => hit(q, o.t)));
    if (narrowed.length) list = narrowed;
  }
  return list.sort((a, b) => a.distance_km - b.distance_km).slice(0, n).map(({ t, ...o }) => o);
}

module.exports = { nearestOffices, distanceKm };
