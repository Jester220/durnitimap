import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiFetch } from "../api/client";
import { BarChart, LineChart } from "../module2/analysis/Charts";
import { money } from "../module2/format";

function Stat({ label, value, note }) {
  return (
    <div className="card !p-4">
      <p className="text-xs uppercase tracking-wide text-stone-600 font-semibold">{label}</p>
      <p className="font-display text-2xl font-bold text-forest mt-1">{value}</p>
      {note && <p className="text-xs text-stone-600 mt-1">{note}</p>}
    </div>
  );
}

export default function AdminReportStatistics() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const names = ["office_id", "service_id", "division", "district", "upazila", "from", "to", "granularity"];
    const entries = names.filter((name) => params.get(name)).map((name) => [name, params.get(name)]);
    return new URLSearchParams(entries).toString();
  }, [params]);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/admin/report-statistics${query ? `?${query}` : ""}`)
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [query]);

  function update(name, value) {
    setLoading(true);
    setError("");
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }

  function updateMany(values) {
    setLoading(true);
    setError("");
    const next = new URLSearchParams(params);
    Object.entries(values).forEach(([name, value]) => {
      if (value) next.set(name, value);
      else next.delete(name);
    });
    setParams(next);
  }

  const locations = data?.filters.locations ?? [];
  const divisions = [...new Set(locations.map((l) => l.division))];
  const districts = [...new Set(locations
    .filter((l) => !params.get("division") || l.division === params.get("division"))
    .map((l) => l.district))];
  const upazilas = [...new Set(locations
    .filter((l) => (!params.get("division") || l.division === params.get("division"))
      && (!params.get("district") || l.district === params.get("district"))
      && l.upazila)
    .map((l) => l.upazila))];

  const s = data?.summary;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-forest">Report Statistics</h1>
        <p className="text-stone-700 mt-1">Review report trends and distributions across offices, services, and locations.</p>
      </div>

      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className="label">Office</span>
          <select className="input" value={params.get("office_id") || ""} onChange={(e) => update("office_id", e.target.value)}>
            <option value="">All offices</option>
            {(data?.filters.offices ?? []).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </label>
        <label>
          <span className="label">Service</span>
          <select className="input" value={params.get("service_id") || ""} onChange={(e) => update("service_id", e.target.value)}>
            <option value="">All services</option>
            {(data?.filters.services ?? [])
              .filter((service) => !params.get("office_id") || String(service.office_id) === params.get("office_id"))
              .map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
          </select>
        </label>
        <label>
          <span className="label">Division</span>
          <select className="input" value={params.get("division") || ""} onChange={(e) => updateMany({ division: e.target.value, district: "", upazila: "" })}>
            <option value="">All divisions</option>
            {divisions.map((division) => <option key={division} value={division}>{division}</option>)}
          </select>
        </label>
        <label>
          <span className="label">District</span>
          <select className="input" value={params.get("district") || ""} onChange={(e) => updateMany({ district: e.target.value, upazila: "" })}>
            <option value="">All districts</option>
            {districts.map((district) => <option key={district} value={district}>{district}</option>)}
          </select>
        </label>
        <label>
          <span className="label">Upazila</span>
          <select className="input" value={params.get("upazila") || ""} onChange={(e) => update("upazila", e.target.value)}>
            <option value="">All upazilas</option>
            {upazilas.map((upazila) => <option key={upazila} value={upazila}>{upazila}</option>)}
          </select>
        </label>
        <label>
          <span className="label">From</span>
          <input className="input" type="date" value={params.get("from") || ""} onChange={(e) => update("from", e.target.value)} />
        </label>
        <label>
          <span className="label">To</span>
          <input className="input" type="date" value={params.get("to") || ""} onChange={(e) => update("to", e.target.value)} />
        </label>
        <label>
          <span className="label">Trend period</span>
          <select className="input" value={params.get("granularity") || "month"} onChange={(e) => update("granularity", e.target.value)}>
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
        </label>
      </div>

      {loading && <p className="text-center py-8">Loading statistics...</p>}
      {error && <div className="alert-error">{error}</div>}
      {data && !loading && s && (
        <>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <Stat label="Total reports" value={s.total} />
            <Stat label="Approved" value={s.approved} note={`${s.total ? Math.round((s.approved / s.total) * 100) : 0}% of reports`} />
            <Stat label="Average paid" value={s.average_paid === null ? "N/A" : money(s.average_paid)} />
            <Stat label="Average waiting" value={s.average_wait === null ? "N/A" : `${s.average_wait} days`} />
            <Stat label="Pending" value={s.pending} />
            <Stat label="Rejected" value={s.rejected} />
            <Stat label="Flagged" value={s.flagged} />
            <Stat label="Repeated visits" value={s.repeated_visit_reports} note={`${s.average_visits === null ? "N/A" : `${s.average_visits} average visits`}`} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card space-y-2">
              <h2 className="font-display text-xl font-bold">Reports by office</h2>
              {data.by_office.length ? (
                <BarChart data={data.by_office.slice(0, 12).map((row) => ({ label: row.name, value: row.report_count }))} label="Reports by office" />
              ) : <p className="text-stone-600 text-sm">No matching reports.</p>}
            </div>
            <div className="card space-y-2">
              <h2 className="font-display text-xl font-bold">Reports by service</h2>
              {data.by_service.length ? (
                <BarChart data={data.by_service.slice(0, 12).map((row) => ({ label: row.name, value: row.report_count }))} color="#c9a227" label="Reports by service" />
              ) : <p className="text-stone-600 text-sm">No matching reports.</p>}
            </div>
          </div>

          <div className="card space-y-3">
            <h2 className="font-display text-xl font-bold">Report trend</h2>
            {data.trend.length ? (
              <>
                <BarChart data={data.trend.map((row) => ({ label: row.period, value: row.report_count }))} color="#57534e" label="Reports over time" />
                <LineChart points={data.trend.map((row) => ({ label: row.period, value: row.average_wait }))} color="#0b3d2e" format={(v) => `${v}`} label="Average waiting time trend" />
              </>
            ) : <p className="text-stone-600 text-sm">No matching trend data.</p>}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card">
              <h2 className="font-display text-xl font-bold mb-3">Office breakdown</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left border-b"><th className="py-2">Office</th><th>Location</th><th>Reports</th><th>Approved</th></tr></thead>
                  <tbody>{data.by_office.map((row) => (
                    <tr key={row.id} className="border-b"><td className="py-2 pr-3 font-semibold">{row.name}</td><td className="pr-3">{row.district}, {row.division}</td><td>{row.report_count}</td><td>{row.approved_count}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <h2 className="font-display text-xl font-bold mb-3">Location breakdown</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left border-b"><th className="py-2">Location</th><th>Reports</th><th>Approved</th></tr></thead>
                  <tbody>{data.by_location.map((row, index) => (
                    <tr key={`${row.division}-${row.district}-${row.upazila}-${index}`} className="border-b"><td className="py-2 pr-3 font-semibold">{[row.upazila, row.district, row.division].filter(Boolean).join(", ")}</td><td>{row.report_count}</td><td>{row.approved_count}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
