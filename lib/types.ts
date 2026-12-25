import type { PointsResult } from "./points.ts";

export type Category = "visa_conditions" | "work_rights" | "pr_pathway" | "entitlements";

export type Source = { n: number; title: string; name: string; url: string; checked: string };

export type AskResponse = {
  answer: string;
  category: Category | null;
  sources: Source[];
  followUps: string[];
};

export type Roadmap = {
  summary: string;
  visas: { subclass: "485" | "189" | "190" | "491"; fit: "strong" | "possible" | "unlikely"; why: string }[];
  immediateSteps: string[];
  timeline: { next3Months: string; next6Months: string; next12Months: string };
  biggestGap: string;
  skillsAssessment: string;
};

export type RoadmapResponse = {
  current: PointsResult;
  upcoming: PointsResult;
  roadmap: Roadmap;
  sources: Source[];
};
