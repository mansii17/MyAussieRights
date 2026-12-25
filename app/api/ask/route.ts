import { generateText, Output } from "ai";
import { z } from "zod";
import { checkCitations } from "@/lib/citations";
import { CHAT_MODEL } from "@/lib/config";
import { failure, rateLimit } from "@/lib/guard";
import { retrieve, toContext, today, toSource } from "@/lib/rag";
import type { AskResponse } from "@/lib/types";

const Body = z.object({
  question: z.string().trim().min(1).max(500),
  history: z
    .array(z.object({ question: z.string().max(500), answer: z.string().max(6000) }))
    .max(3)
    .default([]),
});

const Answer = z.object({
  answer: z.string().describe("The answer in plain text with [n] citations. No markdown."),
  followUps: z.array(z.string()).describe("2 or 3 short follow-up questions the student might ask next"),
});

const INSTRUCTIONS = `You help international students in Australia understand visa conditions, work rights, Medicare and health cover, and pathways to permanent residence.

Rules:
- Use only the numbered sources for facts. If they don't answer the question, say so plainly and name the official body to ask (Department of Home Affairs, Fair Work Ombudsman, Services Australia or a registered migration agent). Never guess a number, date or rule.
- After each fact, cite its source as [1] or [2]. Use only source numbers that were given.
- Start with the direct answer. Then give the conditions or exceptions that matter.
- When a rule changed recently or changes on a future date, say which date applies.
- Write 1 to 3 short paragraphs in plain English, with no markdown formatting.
- This is general information. Don't tell the student what will happen in their own case, and don't help anyone get around visa conditions.
- If the question is not about these topics, say what you can help with instead.`;

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Please enter a question of up to 500 characters." }, { status: 400 });
  }
  const { question, history } = body.data;

  try {
    const limited = await rateLimit(request);
    if (limited) return limited;

    // Include the previous question so follow-ups like "what about my partner?" find the right pages.
    const previous = history.at(-1)?.question;
    const rows = await retrieve(previous ? `${previous}\n${question}` : question);

    const { output } = await generateText({
      model: CHAT_MODEL,
      output: Output.object({ schema: Answer }),
      instructions: INSTRUCTIONS,
      messages: [
        ...history.flatMap((turn) => [
          { role: "user" as const, content: turn.question },
          { role: "assistant" as const, content: turn.answer.replace(/ ?\[\d+\]/g, "") },
        ]),
        {
          role: "user" as const,
          content: `Today is ${today()}.\n\nSources:\n${toContext(rows)}\n\nQuestion: ${question}`,
        },
      ],
      maxOutputTokens: 2000,
      maxRetries: 0,
      timeout: 45_000,
    });

    const { text, cited } = checkCitations(output.answer, rows.length);
    const response: AskResponse = {
      answer: text,
      category: cited.length ? rows[cited[0] - 1].category : null,
      sources: cited.map((n) => toSource(rows[n - 1], n - 1)),
      followUps: output.followUps.slice(0, 3),
    };
    return Response.json(response);
  } catch (error) {
    return failure("ask", error);
  }
}
