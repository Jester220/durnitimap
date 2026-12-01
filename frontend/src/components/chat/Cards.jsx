import { Link } from "react-router-dom";
import { BuildingIcon, CopyIcon, LinkIcon, PinIcon, RouteIcon, WebIcon } from "./Icons";

const money = (n) => `৳ ${Number(n).toLocaleString("en-US")}`;
const pill = "inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-teal-50 hover:border-teal-300 transition-colors";
const mapUrl = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
const copy = (text) => navigator.clipboard?.writeText(text).catch(() => {});

export function ServiceCard({ s, stat }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3 shadow-sm space-y-2.5">
      <div className="flex items-start gap-2.5">
        <span className="grid place-items-center w-9 h-9 rounded-xl bg-teal-50 text-teal-700 shrink-0"><BuildingIcon /></span>
        <div className="min-w-0">
          <p className="font-semibold text-sm leading-tight text-stone-900">{s.service_name}</p>
          <p className="text-xs text-stone-500 truncate">{s.office_name}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        <span className="rounded-full bg-emerald-50 text-emerald-800 px-2.5 py-1">Official</span>
        {s.official_fee !== null && <span className="rounded-full bg-stone-100 px-2.5 py-1">{money(s.official_fee)}</span>}
        {s.processing_days !== null && <span className="rounded-full bg-stone-100 px-2.5 py-1">{s.processing_days} days</span>}
        {stat?.enough && (
          <span className="rounded-full bg-amber-50 text-amber-900 px-2.5 py-1" title="Average of approved user reports (personal experiences)">
            Users paid ~{money(stat.avg_amount_paid)} ({stat.reports})
          </span>
        )}
      </div>
      {s.required_documents.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer font-semibold text-teal-800">Required documents ({s.required_documents.length})</summary>
          <ul className="mt-1.5 space-y-1 text-stone-700">
            {s.required_documents.map((d, i) => <li key={i} className="flex gap-1.5"><span aria-hidden>✓</span>{d}</li>)}
          </ul>
        </details>
      )}
      <div className="flex flex-wrap gap-1.5">
        <Link to={`/offices/${s.office_id}`} className={pill}><BuildingIcon size={14} />Office page</Link>
        <Link to={`/compare/${s.service_id}`} className={pill}>Compare</Link>
        {s.latitude !== null && (
          <a href={mapUrl(s.latitude, s.longitude)} target="_blank" rel="noopener noreferrer" className={pill}><PinIcon size={14} />Map</a>
        )}
      </div>
    </div>
  );
}

export function PlaceCard({ p, first }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-sm">
      {first && (
        <iframe title={`Map of ${p.name}`} src={p.embed_url} loading="lazy" className="w-full h-36 border-0 bg-stone-100" referrerPolicy="no-referrer" />
      )}
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-sm leading-tight">{p.name}</p>
          <span className="shrink-0 rounded-full bg-sky-50 text-sky-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">OpenStreetMap</span>
        </div>
        <p className="text-xs text-stone-600">{p.address}</p>
        <div className="flex flex-wrap gap-1.5">
          <a href={p.google_url} target="_blank" rel="noopener noreferrer" className={pill}><PinIcon size={14} />Google Maps</a>
          <a href={p.directions_url} target="_blank" rel="noopener noreferrer" className={pill}><RouteIcon size={14} />Directions</a>
          <a href={p.osm_url} target="_blank" rel="noopener noreferrer" className={pill}><LinkIcon size={14} />OSM</a>
          <button type="button" onClick={() => copy(p.address)} className={pill}><CopyIcon size={14} />Copy</button>
        </div>
        <p className="text-[11px] text-stone-500">Map data may be incomplete. Confirm with the office.</p>
      </div>
    </div>
  );
}

export function NearestCard({ o, rank }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3 shadow-sm flex gap-3">
      <span className="grid place-items-center w-9 h-9 rounded-xl bg-teal-600 text-white font-bold shrink-0">{rank}</span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-sm leading-tight">{o.office_name}</p>
          <span className="shrink-0 rounded-full bg-emerald-50 text-emerald-800 px-2 py-0.5 text-xs font-bold">{o.distance_km} km</span>
        </div>
        {o.address && <p className="text-xs text-stone-600">{o.address}</p>}
        <div className="flex flex-wrap gap-1.5">
          <Link to={`/offices/${o.office_id}`} className={pill}><BuildingIcon size={14} />Office page</Link>
          <a href={mapUrl(o.latitude, o.longitude)} target="_blank" rel="noopener noreferrer" className={pill}><RouteIcon size={14} />Directions</a>
        </div>
      </div>
    </div>
  );
}

export function WebList({ web }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 space-y-1.5">
      <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5"><WebIcon size={14} />From the web - not verified by DurnitiMap</p>
      <ul className="space-y-1">
        {web.map((w) => (
          <li key={w.url}><a href={w.url} target="_blank" rel="noopener noreferrer" className="text-xs underline text-amber-950 break-words">{w.title}</a></li>
        ))}
      </ul>
    </div>
  );
}
