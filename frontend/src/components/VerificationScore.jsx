import VerificationBadge from "./VerificationBadge";

export default function VerificationScore({ report }) {
  const score = report.verification_score;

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
          Evidence {report.evidence_score}/40 · Completeness {report.completeness_score}/35 · User details {report.user_information_score}/25
        </p>
      )}
    </div>
  );
}
