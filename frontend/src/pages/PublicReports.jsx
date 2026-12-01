import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/useAuth";

const REASONS = [
  "Personal information",
  "Harassment or hate",
  "Spam or irrelevant",
  "False or harmful claim",
  "Other",
];
const money = (n) => `৳ ${Number(n).toLocaleString("en-US")}`;
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function PublicReports() {
  const { user, loading: authLoading } = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loadedPage, setLoadedPage] = useState(0);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({});

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/reports/public?page=${page}`)
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoadedPage(page));
    return () => { cancelled = true; };
  }, [page]);

  const loading = loadedPage !== page;
  async function submitFlag(reportId) {
    setBusy(true);
    setFeedback((current) => ({ ...current, [reportId]: "" }));
    try {
      const result = await apiFetch(`/reports/${reportId}/flags`, {
        method: "POST",
        body: { reason, details },
      });
      setFeedback((current) => ({ ...current, [reportId]: result.message }));
      setOpenId(null);
      setDetails("");
    } catch (err) {
      setFeedback((current) => ({ ...current, [reportId]: err.message }));
    } finally {
      setBusy(false);
    }
  }

  const pages = data ? Math.ceil(data.total / data.page_size) : 0;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-forest">Community reports</h1>
        <p className="mt-1 text-stone-700">
          Approved experiences are anonymous. If a report exposes personal information or breaks the platform rules, let an admin know.
        </p>
      </div>

      {loading && <p className="text-center py-10">Loading community reports...</p>}
      {error && <div className="alert-error">{error}</div>}
      {!loading && !error && data?.reports.length === 0 && (
        <div className="card text-center">There are no approved reports to show yet.</div>
      )}

      {!loading && !error && data?.reports.length > 0 && (
        <>
          <div className="space-y-4">
            {data.reports.map((report) => (
              <article key={report.id} className="card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold">{report.service_name}</h2>
                    <Link to={`/offices/${report.office_id}`} className="text-sm underline">{report.office_name}</Link>
                  </div>
                  <span className="badge-reported">Anonymous report</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-3 text-sm">
                  <p><span className="font-semibold">Paid:</span> {money(report.amount_paid)}</p>
                  <p><span className="font-semibold">Waited:</span> {report.waiting_days} day(s)</p>
                  <p><span className="font-semibold">Visits:</span> {report.visit_count}</p>
                </div>
                <p className="whitespace-pre-line break-words">{report.description}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3">
                  <p className="text-xs text-stone-600">Submitted {formatDate(report.created_at)} · Personal experience, not a verified fact</p>
                  {user ? (
                    <button
                      type="button"
                      className="btn btn-light btn-sm"
                      onClick={() => {
                        setOpenId((current) => current === report.id ? null : report.id);
                        setReason(REASONS[0]);
                        setDetails("");
                      }}
                    >
                      Report this content
                    </button>
                  ) : authLoading ? (
                    <span className="text-xs text-stone-600">Checking sign-in...</span>
                  ) : (
                    <Link to="/login" className="btn btn-light btn-sm">Log in to report</Link>
                  )}
                </div>
                {feedback[report.id] && <p className="text-sm text-forest">{feedback[report.id]}</p>}
                {openId === report.id && (
                  <form
                    className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      submitFlag(report.id);
                    }}
                  >
                    <label className="block">
                      <span className="label">Why are you reporting this?</span>
                      <select className="input" value={reason} onChange={(event) => setReason(event.target.value)}>
                        {REASONS.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className="label">Additional details (optional)</span>
                      <textarea
                        className="input"
                        rows={3}
                        maxLength={500}
                        value={details}
                        onChange={(event) => setDetails(event.target.value)}
                      />
                    </label>
                    <div className="flex gap-2">
                      <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? "Sending..." : "Send report"}</button>
                      <button type="button" className="btn btn-light btn-sm" onClick={() => setOpenId(null)}>Cancel</button>
                    </div>
                  </form>
                )}
              </article>
            ))}
          </div>
          <div className="flex justify-center items-center gap-3">
            <button className="btn btn-light btn-sm" disabled={page <= 1} onClick={() => { setError(""); setPage((n) => n - 1); }}>Previous</button>
            <span className="text-sm">Page {page} of {pages}</span>
            <button className="btn btn-light btn-sm" disabled={page >= pages} onClick={() => { setError(""); setPage((n) => n + 1); }}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
