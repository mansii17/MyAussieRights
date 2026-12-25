import Sources from "@/components/sources";
import type { PointsResult } from "@/lib/points";
import type { Roadmap, RoadmapResponse } from "@/lib/types";

const VISA_NAMES: Record<Roadmap["visas"][number]["subclass"], string> = {
  "485": "Temporary Graduate",
  "189": "Skilled Independent",
  "190": "Skilled Nominated",
  "491": "Skilled Work Regional",
};

const FIT = {
  strong: { label: "Strong fit", className: "bg-emerald-500/15 text-emerald-300" },
  possible: { label: "Possible", className: "bg-amber-500/15 text-amber-300" },
  unlikely: { label: "Unlikely for now", className: "bg-red-500/15 text-red-300" },
};

export default function RoadmapResult({ result }: { result: RoadmapResponse }) {
  const { roadmap, current, upcoming } = result;
  return (
    <div className="mt-10 space-y-8">
      <section>
        <h2 className="text-2xl font-bold">Where you stand</h2>
        <p className="mt-2 leading-relaxed">{roadmap.summary}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Points title="Apply before 1 July 2027" points={current} note="You need at least 65 to be considered. Invited scores are often higher." />
          <Points title="Apply from 1 July 2027" points={upcoming} note="New scale, so don't compare the two totals. Nomination adds 5 to 25 depending on the state. Priority skills points aren't included." />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Visas to consider</h2>
        <ul className="space-y-3">
          {roadmap.visas.map((v) => (
            <li key={v.subclass} className="rounded-lg border border-line bg-panel p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">{VISA_NAMES[v.subclass]} ({v.subclass})</h3>
                <span className={`rounded-full px-2.5 py-0.5 text-xs ${FIT[v.fit].className}`}>{FIT[v.fit].label}</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{v.why}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Do now</h2>
        <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
          {roadmap.immediateSteps.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <p className="mt-4 text-sm leading-relaxed text-muted">Skills assessment: {roadmap.skillsAssessment}</p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Timeline</h2>
        <dl className="space-y-3 leading-relaxed">
          {[
            ["Next 3 months", roadmap.timeline.next3Months],
            ["Next 6 months", roadmap.timeline.next6Months],
            ["Next 12 months", roadmap.timeline.next12Months],
          ].map(([when, what]) => (
            <div key={when}>
              <dt className="text-sm text-accent">{when}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-lg border border-amber-500/40 bg-panel p-4">
        <h2 className="text-sm text-amber-300">Biggest gap to work on</h2>
        <p className="mt-1.5 leading-relaxed">{roadmap.biggestGap}</p>
      </section>

      <Sources sources={result.sources} />
    </div>
  );
}

function Points({ title, points, note }: { title: string; points: PointsResult; note: string }) {
  const range = ({ min, max }: { min: number; max: number }) => (min === max ? min : `${min}–${max}`);
  return (
    <div className="rounded-lg border border-line bg-panel p-4">
      <h3 className="font-bold">{title}</h3>
      {points.ageEligible ? (
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {[["189", points.base], ["190", range(points.with190)], ["491", range(points.with491)]].map(([visa, score]) => (
            <div key={visa}>
              <dt className="text-xs text-muted">{visa}</dt>
              <dd className="text-xl font-bold whitespace-nowrap text-accent">{score}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-sm text-red-300">You need to be 18 to 44 when invited for these visas.</p>
      )}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted">How this adds up</summary>
        <ul className="mt-2 space-y-1">
          {points.breakdown.filter((b) => b.points > 0).map((b) => (
            <li key={b.label} className="flex justify-between"><span>{b.label}</span><span>{b.points}</span></li>
          ))}
        </ul>
      </details>
      <p className="mt-3 text-xs leading-relaxed text-muted">{note}</p>
    </div>
  );
}
