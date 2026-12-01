function calculateVerificationScore({
  description,
  evidenceCount,
  officeId,
  serviceId,
  amountPaid,
  waitingDays,
  visitCount,
}) {
  const narrative = String(description || "").trim();
  const photos = Math.max(0, Math.min(3, Number(evidenceCount) || 0));
  const evidence = photos >= 3 ? 40 : photos === 2 ? 30 : photos === 1 ? 20 : 0;

  const requiredFields = [
    Number.isInteger(officeId) && officeId > 0,
    Number.isInteger(serviceId) && serviceId > 0,
    Number.isFinite(amountPaid) && amountPaid >= 0,
    Number.isInteger(waitingDays) && waitingDays >= 0,
    Number.isInteger(visitCount) && visitCount >= 1,
    narrative.length >= 20,
  ];
  const completeness = Math.round(requiredFields.filter(Boolean).length * (35 / 6));

  const details = narrative.length >= 300 ? 15 : narrative.length >= 100 ? 12 : narrative.length >= 20 ? 8 : 0;
  const numericDetail = [
    Number.isFinite(amountPaid) && amountPaid >= 0,
    Number.isInteger(waitingDays) && waitingDays >= 0,
    Number.isInteger(visitCount) && visitCount >= 1,
  ].filter(Boolean).length * 3.333;
  const userInformation = Math.min(25, Math.round(details + numericDetail));

  return {
    verification_score: Math.min(100, evidence + completeness + userInformation),
    evidence_score: evidence,
    completeness_score: completeness,
    user_information_score: userInformation,
  };
}

module.exports = { calculateVerificationScore };
