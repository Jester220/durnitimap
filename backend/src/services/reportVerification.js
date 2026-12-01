function calculateVerificationScore({
  description,
  evidenceCount,
  officeId,
  serviceId,
  amountPaid,
  waitingDays,
  visitCount,
}) {
  const evidence = evidenceCount >= 3 ? 40 : evidenceCount === 2 ? 30 : evidenceCount === 1 ? 20 : 0;

  const requiredFields = [
    Number.isInteger(officeId),
    Number.isInteger(serviceId),
    Number.isFinite(amountPaid),
    Number.isInteger(waitingDays),
    Number.isInteger(visitCount),
    description.length >= 20,
  ];
  const completeness = Math.round(requiredFields.filter(Boolean).length * (35 / 6));

  const details = description.length >= 300 ? 15 : description.length >= 100 ? 12 : description.length >= 20 ? 8 : 0;
  const numericDetail = [
    amountPaid >= 0,
    waitingDays >= 0,
    visitCount >= 1,
  ].filter(Boolean).length * 3.333;
  const userInformation = Math.min(25, Math.round(details + numericDetail));

  return {
    score: Math.min(100, evidence + completeness + userInformation),
    evidence,
    completeness,
    userInformation,
    evidenceCount,
  };
}

module.exports = { calculateVerificationScore };
