import type { Source } from "@/lib/types";

export default function Sources({ sources, numbered = false }: { sources: Source[]; numbered?: boolean }) {
  if (!sources.length) return null;
  return (
    <div className="mt-4 text-sm">
      <h3 className="mb-1 text-muted">Official sources</h3>
      <ul className="space-y-1">
        {sources.map((s) => (
          <li key={s.n}>
            {numbered && <span className="text-muted">[{s.n}] </span>}
            <a href={s.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              {s.name}: {s.title}
            </a>{" "}
            <span className="text-xs text-muted">
              checked{" "}
              {new Date(s.checked).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
