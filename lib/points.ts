// Points are calculated here, not by the AI model, so they are always consistent.
//
// Current test: https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-independent-189/points-table
// New test (applications from 1 July 2027): https://www.legislation.gov.au/F2026L01742/asmade/2026-12-15/text/original/pdf

export type Profile = {
  age: number;
  english: "competent" | "proficient" | "superior";
  qualification: "diploma" | "bachelor" | "masters_coursework" | "masters_research" | "doctorate";
  /** Australian masters by research or doctorate in an eligible STEM/ICT field. */
  stemResearch: boolean;
  australianStudy: boolean;
  regionalStudy: boolean;
  professionalYear: boolean;
  communityLanguage: boolean;
  /** Skilled work in the nominated or a closely related occupation, last 10 years. */
  overseasYears: number;
  australianYears: number;
  /** ANZSCO skill level of the nominated occupation. */
  skillLevel: "1" | "2" | "other";
  partner: "single" | "citizen_or_pr" | "applicant";
  partnerEnglish: "below" | "competent" | "proficient" | "superior";
  partnerQualification: "none" | "bachelor" | "doctorate";
  partnerSkillsAssessed: boolean;
  partnerUnder45: boolean;
};

export type PointsResult = {
  ageEligible: boolean;
  breakdown: { label: string; points: number }[];
  /** Subclass 189. */
  base: number;
  /** Subclass 190, with nomination. */
  with190: { min: number; max: number };
  /** Subclass 491, with nomination or family sponsorship. */
  with491: { min: number; max: number };
};

/** 189, 190 and 491 applicants must be under 45 when invited. */
const MAX_AGE = 44;

function ageEligible(age: number) {
  return age >= 18 && age <= MAX_AGE;
}

function total(breakdown: PointsResult["breakdown"]) {
  return breakdown.reduce((sum, item) => sum + item.points, 0);
}

function noPartnerPenalty(p: Profile) {
  return p.partner === "single" || p.partner === "citizen_or_pr";
}

export function currentPoints(p: Profile): PointsResult {
  const age = !ageEligible(p.age) ? 0 : p.age < 25 ? 25 : p.age < 33 ? 30 : p.age < 40 ? 25 : 15;

  const english = { competent: 0, proficient: 10, superior: 20 }[p.english];

  const overseas = p.overseasYears >= 8 ? 15 : p.overseasYears >= 5 ? 10 : p.overseasYears >= 3 ? 5 : 0;
  const australian =
    p.australianYears >= 8 ? 20
    : p.australianYears >= 5 ? 15
    : p.australianYears >= 3 ? 10
    : p.australianYears >= 1 ? 5
    : 0;

  const education =
    p.qualification === "doctorate" ? 20
    : p.qualification === "diploma" ? (p.australianStudy ? 10 : 0)
    : 15;

  const research = p.qualification === "doctorate" || p.qualification === "masters_research";
  const partnerEnglishOk = p.partnerEnglish !== "below";
  const partner = noPartnerPenalty(p) ? 10
    : partnerEnglishOk && p.partnerSkillsAssessed && p.partnerUnder45 ? 10
    : partnerEnglishOk ? 5
    : 0;

  const breakdown = [
    { label: "Age", points: age },
    { label: "English", points: english },
    { label: "Skilled work", points: Math.min(20, overseas + australian) },
    { label: "Qualification", points: education },
    { label: "Specialist STEM research", points: research && p.stemResearch && p.australianStudy ? 10 : 0 },
    { label: "Australian study", points: p.australianStudy ? 5 : 0 },
    { label: "Regional study", points: p.australianStudy && p.regionalStudy ? 5 : 0 },
    { label: "Professional Year", points: p.professionalYear ? 5 : 0 },
    { label: "Community language", points: p.communityLanguage ? 5 : 0 },
    { label: "Partner status", points: partner },
  ];
  const base = total(breakdown);
  return {
    ageEligible: ageEligible(p.age),
    breakdown,
    base,
    with190: { min: base + 5, max: base + 5 },
    with491: { min: base + 15, max: base + 15 },
  };
}

function newPartnerPoints(p: Profile) {
  if (noPartnerPenalty(p)) return 20;
  if (!p.partnerUnder45) return 0;
  const { partnerEnglish: english, partnerQualification: degree } = p;
  if (degree === "doctorate") return english === "superior" ? 20 : english === "proficient" ? 15 : 10;
  if (degree === "bachelor") return english === "superior" ? 15 : english === "proficient" ? 10 : 5;
  return english === "superior" ? 10 : english === "proficient" ? 5 : 0;
}

export function newPoints(p: Profile): PointsResult {
  const age =
    p.age < 18 ? 0
    : p.age <= 20 ? 35
    : p.age <= 29 ? 40
    : p.age <= 33 ? 32
    : p.age <= 36 ? 24
    : p.age <= 39 ? 16
    : p.age <= 41 ? 8
    : p.age <= 43 ? 4
    : 0;

  const enoughWork = p.overseasYears + p.australianYears >= 2;
  const work = !enoughWork ? 0 : p.skillLevel === "1" ? 20 : p.skillLevel === "2" ? 10 : 0;

  const breakdown = [
    { label: "Age", points: age },
    { label: "English", points: { competent: 0, proficient: 20, superior: 40 }[p.english] },
    { label: "Skilled work", points: work },
    {
      label: "Qualification",
      points:
        p.qualification === "doctorate" ? 50
        : p.qualification === "diploma" ? (p.australianStudy ? 10 : 0)
        : 20,
    },
    { label: "Australian study", points: p.australianStudy ? 5 : 0 },
    { label: "Community language", points: p.communityLanguage ? 5 : 0 },
    { label: "Partner status", points: newPartnerPoints(p) },
  ];
  const base = total(breakdown);
  // Regional study only counts for the 190 and 491 under the new test.
  const regional = p.australianStudy && p.regionalStudy ? 5 : 0;
  const nominated = { min: base + regional + 5, max: base + regional + 25 };
  return { ageEligible: ageEligible(p.age), breakdown, base, with190: nominated, with491: nominated };
}
