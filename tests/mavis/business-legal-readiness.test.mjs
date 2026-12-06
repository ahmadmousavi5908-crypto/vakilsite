import assert from "node:assert/strict";
import test from "node:test";

import {
  businessLegalReadinessAnswers,
  businessLegalReadinessSections,
  BUSINESS_READINESS_TOTAL_QUESTIONS,
} from "../../src/data/business-legal-readiness.mjs";
import { practiceAreas } from "../../src/data/practice-areas.js";

const questions = businessLegalReadinessSections.flatMap((section) => section.questions);

test("business legal readiness includes eight practical areas and twelve questions", () => {
  assert.equal(businessLegalReadinessSections.length, 8);
  assert.equal(BUSINESS_READINESS_TOTAL_QUESTIONS, 12);
  assert.equal(questions.length, 12);
});

test("business readiness question IDs are unique and complete", () => {
  const ids = questions.map((question) => question.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const question of questions) {
    assert.ok(question.question.length > 20);
    assert.ok(question.action.length > 20);
  }
});

test("every business readiness recommendation links to an existing service area", () => {
  const slugs = new Set(practiceAreas.map((area) => area.slug));
  for (const question of questions) {
    const slug = question.servicePath.replace("/services/", "");
    assert.ok(slugs.has(slug), `Unknown service path for ${question.id}: ${question.servicePath}`);
  }
});

test("answer options include explicit not-applicable choice", () => {
  assert.deepEqual(
    businessLegalReadinessAnswers.map((answer) => answer.value),
    ["yes", "no", "unsure", "not_applicable"],
  );
});
