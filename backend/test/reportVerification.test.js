const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateVerificationScore } = require("../src/services/reportVerification");

const report = {
  description: "A detailed account of the service visit and what happened at the office.",
  officeId: 1,
  serviceId: 2,
  amountPaid: 100,
  waitingDays: 5,
  visitCount: 2,
};

test("evidence score grows with attached photos and caps at 40", () => {
  assert.equal(calculateVerificationScore({ ...report, evidenceCount: 0 }).evidence_score, 0);
  assert.equal(calculateVerificationScore({ ...report, evidenceCount: 1 }).evidence_score, 20);
  assert.equal(calculateVerificationScore({ ...report, evidenceCount: 2 }).evidence_score, 30);
  assert.equal(calculateVerificationScore({ ...report, evidenceCount: 3 }).evidence_score, 40);
  assert.equal(calculateVerificationScore({ ...report, evidenceCount: 4 }).evidence_score, 40);
});

test("score combines evidence, completeness, and user-provided details", () => {
  const score = calculateVerificationScore({ ...report, evidenceCount: 2 });
  assert.equal(score.completeness_score, 35);
  assert.equal(score.user_information_score, 18);
  assert.equal(score.verification_score, 83);
});

test("missing required values reduce completeness", () => {
  const score = calculateVerificationScore({
    ...report,
    officeId: null,
    waitingDays: NaN,
    evidenceCount: 0,
  });
  assert.equal(score.completeness_score, 23);
});

test("invalid or negative values do not count as complete details", () => {
  const score = calculateVerificationScore({
    ...report,
    amountPaid: -1,
    visitCount: 0,
    evidenceCount: 0,
  });
  assert.equal(score.completeness_score, 23);
  assert.equal(score.user_information_score, 11);
});

test("descriptions below the minimum receive no narrative-detail points", () => {
  const score = calculateVerificationScore({
    ...report,
    description: "Too short",
    evidenceCount: 0,
  });
  assert.equal(score.user_information_score, 10);
  assert.equal(score.completeness_score, 29);
});
