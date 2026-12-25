import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCitations } from "../lib/citations.ts";
import { currentPoints, newPoints, type Profile } from "../lib/points.ts";

const graduate: Profile = {
  age: 25, english: "proficient", qualification: "masters_coursework", stemResearch: false,
  australianStudy: true, regionalStudy: false, professionalYear: false, communityLanguage: false,
  overseasYears: 0, australianYears: 0, skillLevel: "1", partner: "single", partnerEnglish: "competent",
  partnerQualification: "none", partnerSkillsAssessed: false, partnerUnder45: true,
};
const pts = (r: ReturnType<typeof currentPoints>, label: string) => r.breakdown.find((b) => b.label === label)?.points;

test("recent graduate, current test", () => {
  const r = currentPoints(graduate); // 30 + 10 + 15 + 5 + 10
  assert.equal(r.base, 70);
  assert.equal(r.with190.min, 75);
  assert.equal(r.with491.max, 85);
});

test("recent graduate, new test", () => {
  const r = newPoints(graduate); // 40 + 20 + 20 + 5 + 20
  assert.equal(r.base, 105);
  assert.deepEqual(r.with190, { min: 110, max: 130 });
});

test("age bands", () => {
  const current: [number, number][] = [[17, 0], [18, 25], [24, 25], [25, 30], [32, 30], [33, 25], [39, 25], [40, 15], [44, 15], [45, 0]];
  const upcoming: [number, number][] = [[17, 0], [18, 35], [20, 35], [21, 40], [29, 40], [30, 32], [33, 32], [34, 24], [36, 24], [37, 16], [39, 16], [40, 8], [41, 8], [42, 4], [43, 4], [44, 0]];
  for (const [age, points] of current) assert.equal(pts(currentPoints({ ...graduate, age }), "Age"), points, `current ${age}`);
  for (const [age, points] of upcoming) assert.equal(pts(newPoints({ ...graduate, age }), "Age"), points, `new ${age}`);
  assert.equal(currentPoints({ ...graduate, age: 45 }).ageEligible, false);
});

test("work experience: bands, cap, and new skill-level rule", () => {
  const work = (o: number, a: number) => pts(currentPoints({ ...graduate, overseasYears: o, australianYears: a }), "Skilled work");
  assert.equal(work(2, 0), 0);
  assert.equal(work(3, 0), 5);
  assert.equal(work(5, 1), 15);
  assert.equal(work(8, 5), 20); // 15 + 15, capped
  const next = (o: number, a: number, skillLevel: Profile["skillLevel"]) =>
    pts(newPoints({ ...graduate, overseasYears: o, australianYears: a, skillLevel }), "Skilled work");
  assert.equal(next(1, 0, "1"), 0);
  assert.equal(next(1, 1, "1"), 20);
  assert.equal(next(2, 0, "2"), 10);
  assert.equal(next(9, 0, "other"), 0);
});

test("partner points", () => {
  const p: Profile = { ...graduate, partner: "applicant" };
  const both = (x: Partial<Profile>) => [currentPoints, newPoints].map((f) => pts(f({ ...p, ...x }), "Partner status"));
  assert.deepEqual(both({}), [5, 0]);
  assert.deepEqual(both({ partnerSkillsAssessed: true }), [10, 0]);
  assert.deepEqual(both({ partnerEnglish: "below", partnerSkillsAssessed: true }), [0, 0]);
  assert.deepEqual(both({ partnerQualification: "doctorate", partnerEnglish: "superior" }), [5, 20]);
  assert.deepEqual(both({ partnerQualification: "bachelor", partnerEnglish: "proficient" }), [5, 10]);
  assert.deepEqual(both({ partnerEnglish: "superior", partnerUnder45: false }), [5, 0]);
});

test("regional study counts for the 189 now but not under the new test", () => {
  const p = { ...graduate, regionalStudy: true };
  assert.equal(currentPoints(p).base, 75);
  assert.equal(newPoints(p).base, 105);
  assert.equal(newPoints(p).with491.min, 115);
});

test("citations: drops invented sources and splits lists", () => {
  const r = checkCitations("Yes [2]. Also [9] this [1, 2].", 3);
  assert.equal(r.text, "Yes [2]. Also this [1][2].");
  assert.deepEqual(r.cited, [2, 1]);
});
