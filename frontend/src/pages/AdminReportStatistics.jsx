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

function DistributionList({ rows, label }) {
  const max = Math.max(1, ...rows.map((row) => row.report_count));

  return (
    <ol className="space-y-4" aria-label={label}>
      {rows.map((row, index) => (
        <li key={row.id} className="space-y-1.5">
          <div className="flex items-start justify-between gap-3 text-sm">
            <span className="min-w-0 font-semibold leading-snug">
              <span className="mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest-soft text-xs font-bold text-forest">
                {index + 1}
              </span>
              {row.name}
            </span>
            <span className="shrink-0 rounded bg-stone-100 px-2 py-0.5 font-bold tabular-nums">
              {row.report_count}
            </span>
          </div>
          <div
            className="h-2.5 overflow-hidden rounded-full bg-stone-100"
            role="progressbar"
            aria-label={`${row.name}: ${row.report_count} reports`}
            aria-valuemin="0"
            aria-valuemax={max}
            aria-valuenow={row.report_count}
          >
            <div
              className="h-full rounded-full bg-forest"
              style={{ width: `${(row.report_count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

function BreakdownTable({ title, columns, rows, emptyMessage }) {
  return (
    <div className="card min-w-0">
      <h2 className="font-display text-xl font-bold text-forest mb-3">{title}</h2>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b-2 border-stone-200 text-left text-xs uppercase tracking-wide text-stone-600">
                {columns.map((column) => (
                  <th
                    key={column.key}
                    className={`py-2 pr-4 font-semibold last:pr-0 ${column.numeric ? "text-right" : ""}`}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-stone-100 last:border-0">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`py-3 pr-4 align-top last:pr-0 ${column.numeric ? "whitespace-nowrap text-right tabular-nums" : ""} ${column.emphasis ? "font-semibold" : ""}`}
                    >
                      {column.render ? column.render(row) : row[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-stone-600">{emptyMessage}</p>
      )}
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
      <div className="border-b-2 border-forest/15 pb-4">
        <h1 className="font-display text-3xl font-bold text-forest">Report Statistics</h1>
        <p className="text-stone-700 mt-1">Compare report volumes by office and service, then explore trends and locations.</p>
      </div>

      <section className="card" aria-labelledby="statistics-filters-title">
        <div className="mb-4">
          <h2 id="statistics-filters-title" className="font-display text-xl font-bold text-forest">Filters</h2>
          <p className="text-sm text-stone-600 mt-0.5">Narrow the results by office, service, location, or date.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
      </section>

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
            <section className="card space-y-4" aria-labelledby="office-chart-title">
              <div>
                <h2 id="office-chart-title" className="font-display text-xl font-bold text-forest">Reports by office</h2>
                <p className="text-sm text-stone-600 mt-1">Top 10 offices, ranked by report count.</p>
              </div>
              {data.by_office.length ? (
                <DistributionList rows={data.by_office.slice(0, 10)} label="Top offices by reports" />
              ) : <p className="text-stone-600 text-sm">No office reports match these filters.</p>}
            </section>
            <section className="card space-y-4" aria-labelledby="service-chart-title">
              <div>
                <h2 id="service-chart-title" className="font-display text-xl font-bold text-forest">Reports by service</h2>
                <p className="text-sm text-stone-600 mt-1">Top 10 services, ranked by report count.</p>
              </div>
              {data.by_service.length ? (
                <DistributionList rows={data.by_service.slice(0, 10)} label="Top services by reports" />
              ) : <p className="text-stone-600 text-sm">No service reports match these filters.</p>}
            </section>
          </div>

          <section className="card space-y-3" aria-labelledby="trend-title">
            <div>
              <h2 id="trend-title" className="font-display text-xl font-bold text-forest">Report trend</h2>
              <p className="text-sm text-stone-600 mt-1">Report volume and average waiting time over the selected period.</p>
            </div>
            {data.trend.length ? (
              <>
                <div>
                  <p className="text-sm font-semibold text-stone-700">Reports per period</p>
                  <BarChart data={data.trend.map((row) => ({ label: row.period, value: row.report_count }))} color="#57534e" label="Reports over time" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-stone-700">Average waiting time (days)</p>
                  <LineChart points={data.trend.map((row) => ({ label: row.period, value: row.average_wait }))} color="#0b3d2e" format={(v) => `${v}`} label="Average waiting time trend" />
                </div>
              </>
            ) : <p className="text-stone-600 text-sm">No matching trend data.</p>}
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <BreakdownTable
              title="Office breakdown"
              columns={[
                { key: "name", label: "Office", emphasis: true },
                { key: "location", label: "Location", render: (row) => [row.district, row.division].filter(Boolean).join(", ") || "—" },
                { key: "report_count", label: "Reports", numeric: true },
                { key: "approved_count", label: "Approved", numeric: true },
              ]}
              rows={data.by_office}
              emptyMessage="No office reports match these filters."
            />
            <BreakdownTable
              title="Service breakdown"
              columns={[
                { key: "name", label: "Service", emphasis: true },
                { key: "office_name", label: "Office" },
                { key: "report_count", label: "Reports", numeric: true },
                { key: "approved_count", label: "Approved", numeric: true },
              ]}
              rows={data.by_service}
              emptyMessage="No service reports match these filters."
            />
          </div>
          <BreakdownTable
            title="Location breakdown"
            columns={[
              { key: "location", label: "Location", emphasis: true, render: (row) => [row.upazila, row.district, row.division].filter(Boolean).join(", ") || "—" },
              { key: "report_count", label: "Reports", numeric: true },
              { key: "approved_count", label: "Approved", numeric: true },
            ]}
            rows={data.by_location.map((row, index) => ({ ...row, id: `${row.division}-${row.district}-${row.upazila}-${index}` }))}
            emptyMessage="No location reports match these filters."
          />
        </>
      )}
    </div>
  );
}
