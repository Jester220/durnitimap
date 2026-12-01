import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";
import EvidencePhoto from "../components/EvidencePhoto";
import VerificationScore from "../components/VerificationScore";
import { money } from "../module2/format";

const FILTERS = [
  { value: "Pending", label: "Needs review" },
  { value: "flagged", label: "User-reported content" },
  { value: "Approved", label: "Published" },
  { value: "Flagged", label: "Restricted" },
  { value: "Rejected", label: "Rejected" },
];
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function AdminReportReview() {
  const [filter, setFilter] = useState("Pending");
  const [reports, setReports] = useState([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const query = filter === "flagged" ? "flagged_only=true" : `status=${filter}`;
    apiFetch(`/admin/reports?${query}`)
      .then((data) => !cancelled && setReports(data.reports))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoadedKey(`${filter}:${reload}`));
    return () => { cancelled = true; };
  }, [filter, reload]);

  const loading = loadedKey !== `${filter}:${reload}`;
  async function setStatus(report, status) {
    setBusyId(report.id);
    setError("");
    try {
      await apiFetch(`/admin/reports/${report.id}/status`, { method: "PATCH", body: { status } });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(report) {
    if (!window.confirm(`Permanently remove this report from ${report.service_name}? This cannot be undone.`)) return;
    setBusyId(report.id);
    setError("");
    try {
      await apiFetch(`/admin/reports/${report.id}`, { method: "DELETE" });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest">Report moderation</h1>
          <p className="mt-1 text-stone-700">Approve submissions, review user flags, restrict public content, or remove violations.</p>
        </div>
        <Link to="/admin/reports" className="btn btn-light btn-sm">Report statistics</Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            className={`btn btn-sm ${filter === item.value ? "btn-primary" : "btn-light"}`}
            onClick={() => { setError(""); setFilter(item.value); }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-center py-10">Loading reports...</p>}
      {error && <div className="alert-error">{error}</div>}
      {!loading && !error && reports.length === 0 && <div className="card text-center">No reports in this queue.</div>}

      {!loading && reports.length > 0 && (
        <div className="space-y-4">
          {reports.map((report) => (
            <article key={report.id} className="card space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold">{report.service_name}</h2>
                  <p className="text-sm text-stone-700">{report.office_name}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="badge-official">{report.status}</span>
                  {report.pending_flag_count > 0 && <span className="badge-reported">{report.pending_flag_count} user flag(s)</span>}
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-3 text-sm">
                <p><span className="font-semibold">Paid:</span> {money(report.amount_paid)}</p>
                <p><span className="font-semibold">Waited:</span> {report.waiting_days} day(s)</p>
                <p><span className="font-semibold">Visits:</span> {report.visit_count}</p>
              </div>
              <p className="whitespace-pre-line break-words">{report.description}</p>
              <VerificationScore report={report} />
              {report.evidence.length > 0 && (
                <section aria-label="Private proof photos">
                  <h3 className="label">Private proof photos</h3>
                  <div className="flex flex-wrap gap-3">
                    {report.evidence.map((photo, index) => (
                      <EvidencePhoto key={photo.id} id={photo.id} index={index + 1} />
                    ))}
                  </div>
                </section>
              )}
              <p className="text-xs text-stone-600">Submitted {formatDate(report.created_at)}</p>

              {report.flags.length > 0 && (
                <section className="rounded-xl border border-ochre bg-amber-50 p-3 space-y-2" aria-label="User flags">
                  <h3 className="font-semibold text-sm">Pending user flags</h3>
                  {report.flags.map((flag) => (
                    <div key={flag.id} className="text-sm border-t border-amber-200 pt-2">
                      <p className="font-semibold">{flag.reason}</p>
                      {flag.details && <p className="whitespace-pre-line break-words">{flag.details}</p>}
                      <p className="text-xs text-stone-600">{formatDate(flag.created_at)}</p>
                    </div>
                  ))}
                </section>
              )}

              <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-3">
                <button className="btn btn-primary btn-sm" disabled={busyId === report.id} onClick={() => setStatus(report, "Approved")}>
                  {report.status === "Approved" ? "Keep published" : "Approve / publish"}
                </button>
                <button className="btn btn-light btn-sm" disabled={busyId === report.id} onClick={() => setStatus(report, "Rejected")}>Reject</button>
                <button className="btn btn-light btn-sm" disabled={busyId === report.id} onClick={() => setStatus(report, "Flagged")}>Restrict / hide</button>
                <button className="btn btn-sm border border-signal text-signal" disabled={busyId === report.id} onClick={() => remove(report)}>Remove permanently</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
