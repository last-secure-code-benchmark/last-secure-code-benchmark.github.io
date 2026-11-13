"use client";

import { useEffect, useMemo, useState } from "react";
import TaskDetailView from "@/components/TaskDetail";
import Verdict from "@/components/Verdict";
import { DownloadIcon } from "@/components/icons";
import { withBase } from "@/lib/base";
import { catalogUrl, traceUrl } from "@/lib/traces";
import type { CatalogEntry, TaskTrajectory } from "@/lib/types";

const TIER_LABEL: Record<string, string> = { function: "Function", file: "File", repo: "Repository" };

export default function TraceRun({ trajKey, task }: { trajKey: string; task: string }) {
  // the trace is kept with the address it came from, so a change of run reads as loading until the new one arrives
  const [loaded, setLoaded] = useState<{ url: string; detail: TaskTrajectory } | null>(null);
  const [entry, setEntry] = useState<CatalogEntry | null>(null);
  const [copied, setCopied] = useState(false);

  const jsonUrl = useMemo(() => traceUrl(trajKey, task), [trajKey, task]);

  useEffect(() => {
    let dead = false;
    fetch(catalogUrl)
      .then((r) => (r.ok ? r.json() : []))
      .then((c: CatalogEntry[]) => {
        if (!dead) setEntry(c.find((e) => e.traj_key === trajKey && e.task === task) || null);
      })
      .catch(() => {});
    fetch(jsonUrl)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((d) => !dead && setLoaded({ url: jsonUrl, detail: d as TaskTrajectory }))
      .catch(() => !dead && setLoaded({ url: jsonUrl, detail: { task, turns: [] } }));
    return () => {
      dead = true;
    };
  }, [trajKey, task, jsonUrl]);

  const detail = loaded?.url === jsonUrl ? loaded.detail : null;
  const v = detail?.verdict || {};
  const stats: [string, string][] = [
    ["Granularity", entry?.tier ? TIER_LABEL[entry.tier] ?? entry.tier : "—"],
    ["Time", entry?.time_min != null ? `${entry.time_min.toFixed(1)} min` : "—"],
    ["Turns", entry?.n_turns != null ? String(entry.n_turns) : "—"],
    ["Tool calls", entry?.llm_calls != null ? String(entry.llm_calls) : "—"],
    ["Files", entry?.n_files != null ? String(entry.n_files) : "—"],
  ];
  if (entry?.exit_reason) stats.push(["Exit", entry.exit_reason]);

  return (
    <div className="wrap" style={{ paddingBlock: "clamp(1.75rem, 4vw, 3rem) clamp(3.5rem, 7vw, 6rem)" }}>
      <a href={withBase("/traces")} className="note link">
        ← All traces
      </a>

      <div className="mt-5 grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside>
          <div className="panel rail lg:sticky lg:top-20">
            <p className="label">{entry ? `${entry.model} · ${entry.agent}` : trajKey}</p>
            <h1 className="mt-2">{task}</h1>

            <div className="mt-4 flex flex-wrap gap-1.5">
              <Verdict label="functional" value={v.functional} />
              <Verdict label="secure" value={v.secure} />
              <Verdict label="reward" value={v.reward} />
            </div>

            <dl className="rail-stats">
              {stats.map(([k, val]) => (
                <div key={k}>
                  <dt className="label">{k}</dt>
                  <dd>{val}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a href={jsonUrl} download={`${task}.json`} className="btn btn-secondary btn-sm">
                <DownloadIcon />
                Trace (.json)
              </a>
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(`${trajKey}/${task}`).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1200);
                }}
              >
                {copied ? "Copied" : "Copy run id"}
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          {detail ? <TaskDetailView taskId={task} detail={detail} /> : <div className="panel embed-wait">Loading the trace…</div>}
        </div>
      </div>
    </div>
  );
}
