import { generateText, Output } from "ai";
import { z } from "zod";
import { CHAT_MODEL } from "@/lib/config";
import { failure, rateLimit } from "@/lib/guard";
import { currentPoints, newPoints, type PointsResult } from "@/lib/points";
import { byCategory, toContext, today, toSource } from "@/lib/rag";
import type { RoadmapResponse } from "@/lib/types";

const Body = z.object({
  field: z.string().trim().min(2).max(100),
  state: z.enum(["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"]),
  visa: z.enum(["500", "485", "other"]),
  age: z.number().int().min(16).max(80),
  english: z.enum(["competent", "proficient", "superior"]),
  qualification: z.enum(["diploma", "bachelor", "masters_coursework", "masters_research", "doctorate"]),
  stemResearch: z.boolean(),
  australianStudy: z.boolean(),
  regionalStudy: z.boolean(),
  professionalYear: z.boolean(),
  communityLanguage: z.boolean(),
  overseasYears: z.number().int().min(0).max(10),
  australianYears: z.number().int().min(0).max(10),
  skillLevel: z.enum(["1", "2", "other"]),
  partner: z.enum(["single", "citizen_or_pr", "applicant"]),
  partnerEnglish: z.enum(["below", "competent", "proficient", "superior"]),
  partnerQualification: z.enum(["none", "bachelor", "doctorate"]),
  partnerSkillsAssessed: z.boolean(),
  partnerUnder45: z.boolean(),
});

const RoadmapSchema = z.object({
  summary: z.string().describe("2 sentences on where this student stands"),
  visas: z.array(
    z.object({
      subclass: z.enum(["485", "189", "190", "491"]),
      fit: z.enum(["strong", "possible", "unlikely"]),
      why: z.string().describe("1 or 2 sentences"),
    }),
  ),
  immediateSteps: z.array(z.string()).describe("3 to 5 specific actions to take now"),
  timeline: z.object({ next3Months: z.string(), next6Months: z.string(), next12Months: z.string() }),
  biggestGap: z.string().describe("The one thing that would help most"),
  skillsAssessment: z.string().describe("The likely assessing authority for this field, and to confirm it"),
});

const INSTRUCTIONS = `You turn an international student's profile into a practical plan towards Australian permanent residence.

Rules:
- The points are already calculated. Use them exactly as given. Never recalculate them or state a different score.
- Take visa rules, dates and costs only from the sources. Don't state invitation cut-off scores, processing times or chances of success, because they change and aren't in the sources.
- Reaching 65 points only makes someone eligible for consideration. Never imply that an invitation is guaranteed.
- Only suggest the 485 if the student isn't already on one and is 35 or under, unless a listed exception could apply.
- Never tell the student they are eligible or will be granted a visa. Say they may be eligible, and what to check.
- You don't know the student's nationality. The length of a 485 depends on qualification and nationality, so give the standard length and say that some nationalities, such as Indian, have different periods.
- Scores under the two points tests are on different scales. Don't compare the totals or say one is better.
- For the skills assessment, name the authority usually used for the field and say to confirm it against the occupation list on the Home Affairs website.
- If the student is outside the age limit for points-tested visas, say so first and suggest speaking to a registered migration agent about other options.
- Plain English, no markdown, no citation markers. Speak to the student as "you".`;

function describe(p: PointsResult) {
  const parts = p.breakdown.map((b) => `${b.label} ${b.points}`).join(", ");
  const range = (r: { min: number; max: number }) => (r.min === r.max ? `${r.min}` : `${r.min} to ${r.max}`);
  return `189: ${p.base}. 190 with nomination: ${range(p.with190)}. 491 with nomination: ${range(p.with491)}. (${parts})`;
}

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Please check your answers and try again." }, { status: 400 });
  }
  const profile = body.data;

  try {
    const limited = await rateLimit(request);
    if (limited) return limited;

    const current = currentPoints(profile);
    const upcoming = newPoints(profile);
    const rows = await byCategory("pr_pathway");

    const { output } = await generateText({
      model: CHAT_MODEL,
      output: Output.object({ schema: RoadmapSchema }),
      instructions: INSTRUCTIONS,
      prompt: `Today is ${today()}.

Sources:
${toContext(rows)}

Student profile:
${JSON.stringify(profile, null, 2)}

Within the age limit (under 45): ${current.ageEligible ? "yes" : "no"}
Points if applying before 1 July 2027: ${describe(current)}
Points if applying on or after 1 July 2027: ${describe(upcoming)}
Priority skills points (50) under the new test are not included, because the Minister sets who qualifies.`,
      maxOutputTokens: 3000,
      maxRetries: 0,
      timeout: 60_000,
    });

    const response: RoadmapResponse = {
      current,
      upcoming,
      roadmap: output,
      sources: rows.map(toSource),
    };
    return Response.json(response);
  } catch (error) {
    return failure("roadmap", error);
  }
}
