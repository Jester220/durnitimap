import VerificationBadge from "./VerificationBadge";

export default function VerificationScore({ report }) {
  const score = report.verification_score == null ? null : Number(report.verification_score);

  return (
    <div className="rounded-md border border-ochre bg-amber-50 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="font-semibold text-forest">Report Verification Score</p>
          <VerificationBadge score={score} />
        </div>
        <p className="font-display text-2xl font-bold text-forest">
          {score === null ? "Calculating" : `${score}/100`}
        </p>
      </div>
      {score !== null && (
        <p className="text-xs text-stone-700 mt-1">
          Evidence {report.evidence_score}/40 · Completeness {report.completeness_score}/35 · User-provided details {report.user_information_score}/25
        </p>
      )}
      <p className="text-xs text-stone-600 mt-1">
        This is a submission-quality signal, not proof that a report is true.
      </p>
      <details className="text-xs text-stone-700 mt-2">
        <summary className="cursor-pointer font-semibold">How is this score calculated?</summary>
        <ul className="list-disc pl-5 mt-1 space-y-1">
          <li>Evidence: 0, 20, 30, or 40 points for zero to three attached photos.</li>
          <li>Completeness: up to 35 points across six required report fields.</li>
          <li>User-provided details: up to 25 points for valid reported values and description length.</li>
        </ul>
        <p className="mt-1">The score helps prioritize review; it does not automatically approve or reject reports.</p>
      </details>
    </div>
  );
}
