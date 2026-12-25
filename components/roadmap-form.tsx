"use client";

import { useEffect, useRef, useState } from "react";
import RoadmapResult from "@/components/roadmap-result";
import type { Profile } from "@/lib/points";
import { post } from "@/lib/post";
import type { RoadmapResponse } from "@/lib/types";

type Form = Profile & { field: string; state: string; visa: string };

const INITIAL: Form = {
  field: "",
  state: "VIC",
  visa: "500",
  age: 25,
  english: "proficient",
  qualification: "masters_coursework",
  stemResearch: false,
  australianStudy: true,
  regionalStudy: false,
  professionalYear: false,
  communityLanguage: false,
  overseasYears: 0,
  australianYears: 0,
  skillLevel: "1",
  partner: "single",
  partnerEnglish: "competent",
  partnerQualification: "none",
  partnerSkillsAssessed: false,
  partnerUnder45: true,
};

type Options = [value: string, label: string][];
const OPTIONS = {
  state: ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"].map((s) => [s, s]),
  visa: [["500", "Student (500)"], ["485", "Temporary Graduate (485)"], ["other", "Other"]],
  english: [
    ["competent", "Competent (IELTS 6 or equivalent)"],
    ["proficient", "Proficient (IELTS 7 or equivalent)"],
    ["superior", "Superior (IELTS 8 or equivalent)"],
  ],
  qualification: [
    ["diploma", "Diploma or trade"],
    ["bachelor", "Bachelor"],
    ["masters_coursework", "Masters by coursework"],
    ["masters_research", "Masters by research"],
    ["doctorate", "PhD"],
  ],
  skillLevel: [
    ["1", "Level 1 (most degree-level jobs)"],
    ["2", "Level 2 (most diploma-level jobs)"],
    ["other", "Other or not sure"],
  ],
  partner: [
    ["single", "Single"],
    ["citizen_or_pr", "Partner is an Australian citizen or PR"],
    ["applicant", "Partner would apply with me"],
  ],
  partnerEnglish: [
    ["below", "Below Competent"],
    ["competent", "Competent"],
    ["proficient", "Proficient"],
    ["superior", "Superior"],
  ],
  partnerQualification: [["none", "Below bachelor"], ["bachelor", "Bachelor or masters"], ["doctorate", "PhD"]],
} satisfies Record<string, string[][]>;

export default function RoadmapForm() {
  const [form, setForm] = useState(INITIAL);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<RoadmapResponse | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [result]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      setResult(await post<RoadmapResponse>("/api/roadmap", form));
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
  }

  const select = (key: keyof typeof OPTIONS, label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <select className="field" value={form[key]} onChange={(e) => set(key, e.target.value as never)}>
        {(OPTIONS[key] as Options).map(([value, text]) => (
          <option key={value} value={value}>{text}</option>
        ))}
      </select>
    </Field>
  );

  const number = (key: "age" | "overseasYears" | "australianYears", label: string, min: number, max: number) => (
    <Field label={label}>
      <input
        className="field"
        type="number"
        inputMode="numeric"
        required
        min={min}
        max={max}
        value={Number.isNaN(form[key]) ? "" : form[key]}
        onChange={(e) => set(key, e.target.valueAsNumber)}
      />
    </Field>
  );

  const check = (key: "stemResearch" | "australianStudy" | "regionalStudy" | "professionalYear" | "communityLanguage" | "partnerSkillsAssessed" | "partnerUnder45", label: string) => (
    <label className="flex items-start gap-2.5 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 size-4 accent-accent-strong"
        checked={form[key]}
        onChange={(e) => set(key, e.target.checked)}
      />
      {label}
    </label>
  );

  const research = form.qualification === "masters_research" || form.qualification === "doctorate";

  return (
    <div className="py-10">
      <h1 className="text-3xl font-bold tracking-tight">Your PR roadmap</h1>
      <p className="mt-3 text-muted">
        See your estimated points for the 189, 190 and 491 visas and what to do next. A new points test starts on
        1 July 2027, so you&apos;ll see both.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-8">
        <Group title="About you">
          <Field label="Field of study or occupation">
            <input
              className="field"
              required
              minLength={2}
              maxLength={100}
              placeholder="e.g. Information Technology"
              value={form.field}
              onChange={(e) => set("field", e.target.value)}
            />
          </Field>
          {number("age", "Age", 16, 80)}
          {select("visa", "Current visa")}
          {select("state", "State or territory")}
          {select("english", "English test level")}
        </Group>

        <Group title="Study">
          {select("qualification", "Highest qualification (finished or nearly finished)")}
          <div className="space-y-2.5 sm:col-span-2">
            {check("australianStudy", "It's from an Australian institution, with at least 2 academic years of study here")}
            {form.australianStudy && check("regionalStudy", "I lived and studied in a designated regional area")}
            {form.australianStudy && research && check("stemResearch", "My research degree is in science, technology, engineering, maths or IT")}
            {check("professionalYear", "I've completed a Professional Year in Australia")}
            {check("communityLanguage", "I hold a credentialled community language (NAATI) qualification")}
          </div>
        </Group>

        <Group title="Skilled work in your occupation (last 10 years, 20+ hours a week)">
          {number("australianYears", "Full years in Australia", 0, 10)}
          {number("overseasYears", "Full years overseas", 0, 10)}
          {select("skillLevel", "Occupation skill level", "ANZSCO level. Used in the new test.")}
        </Group>

        <Group title="Partner">
          {select("partner", "Relationship")}
          {form.partner === "applicant" && (
            <>
              {select("partnerEnglish", "Partner's English")}
              {select("partnerQualification", "Partner's qualification")}
              <div className="space-y-2.5 self-end">
                {check("partnerUnder45", "Partner is under 45")}
                {check("partnerSkillsAssessed", "Partner has a skills assessment for a listed occupation")}
              </div>
            </>
          )}
        </Group>

        <button
          disabled={loading}
          className="w-full cursor-pointer rounded-lg bg-accent-strong py-3 text-white disabled:cursor-default disabled:opacity-60"
        >
          {loading ? "Building your roadmap…" : "Build my roadmap"}
        </button>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      </form>

      <div ref={resultRef} className="scroll-mt-20" aria-live="polite">
        {result && <RoadmapResult result={result} />}
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 font-bold">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
