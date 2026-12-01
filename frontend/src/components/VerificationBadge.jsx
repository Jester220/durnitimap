export default function VerificationBadge({ score }) {
  const level = score === null
    ? { label: "Calculating", className: "badge-reported" }
    : score >= 80
      ? { label: "Strong submission signal", className: "badge-official" }
      : score >= 50
        ? { label: "Moderate submission signal", className: "badge-reported" }
        : { label: "Limited submission signal", className: "alert-error !inline-block !px-2 !py-0.5" };

  return (
    <span className={level.className} title="Report Verification Score">
      {level.label} {score !== null ? `- ${score}/100` : ""}
    </span>
  );
}
