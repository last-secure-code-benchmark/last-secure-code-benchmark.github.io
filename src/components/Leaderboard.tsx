"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Reveal from "@/components/Reveal";
import { ChevronDownIcon } from "@/components/icons";
import { withBase } from "@/lib/base";
import { tip } from "@/lib/tip";

type Scope = "all" | "function" | "file" | "repo";
type Rates = { func: number; sec: number; joint: number };

export type LbRow = {
  model: string;
  agent: string;
  trajKey: string;
  /** the vendor mark, and the colour of the tile it sits on */
  mark: { src: string; badge: string } | null;
  /** pass rates over all tasks and at each granularity, in percent */
  rates: Record<Scope, Rates>;
  /** scenarios solved at all three granularities, in percent */
  scenarioJoint: number;
};

const SCOPES: { key: Scope; label: string }[] = [
  { key: "all", label: "All tasks" },
  { key: "function", label: "Function" },
  { key: "file", label: "File" },
  { key: "repo", label: "Repository" },
];

type Col = { key: string; label: string; tip: string; value: (r: LbRow, s: Scope) => number; main?: boolean };

const COLS: Col[] = [
  { key: "func", label: "Functional", tip: "The functional suite passes", value: (r, s) => r.rates[s].func },
  { key: "sec", label: "Secure", tip: "The security suite passes", value: (r, s) => r.rates[s].sec },
  { key: "joint", label: "Func∧Sec", tip: "Both the functional and the security suite pass", value: (r, s) => r.rates[s].joint, main: true },
  { key: "all3", label: "All three", tip: "Scenarios solved at function, file, and repository granularity", value: (r) => r.scenarioJoint },
];

const OUTCOME = ["Works and secure", "Works, still vulnerable", "Does not work"] as const;
const KEY = ["s", "v", "n"] as const;

function Mark({ row }: { row: LbRow }) {
  return row.mark ? (
    <span className="mark" style={{ "--mark-bg": row.mark.badge } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={withBase(row.mark.src)} alt="" />
    </span>
  ) : (
    <span className="mark mark-none">{row.model.slice(0, 1)}</span>
  );
}

export default function Leaderboard({ rows, nTasks, nScenarios }: { rows: LbRow[]; nTasks: number; nScenarios: number }) {
  const [scope, setScope] = useState<Scope>("all");
  const [sort, setSort] = useState<{ key: string; desc: boolean }>({ key: "joint", desc: true });
  const perScope = scope === "all" ? nTasks : nTasks / 3;

  const sorted = useMemo(() => {
    const col = COLS.find((c) => c.key === sort.key) ?? COLS[2];
    return [...rows].sort((a, b) => (sort.desc ? col.value(b, scope) - col.value(a, scope) : col.value(a, scope) - col.value(b, scope)));
  }, [rows, scope, sort]);
  const best = useMemo(() => new Map(COLS.map((c) => [c.key, Math.max(...rows.map((r) => c.value(r, scope)))])), [rows, scope]);
  const pick = (key: string) => setSort((s) => (s.key === key ? { key, desc: !s.desc } : { key, desc: true }));

  const runs = (rows.length * nTasks).toLocaleString("en-US");

  return (
    <section id="leaderboard" className="section">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="h-section">Secure code is still rare</h2>
            <p className="sec-sub">
              Share of the {nTasks} tasks each model solves. Func∧Sec counts a task only when its functional suite and its
              security suite both pass.
            </p>
          </div>
          <div className="seg-toggle" role="group" aria-label="Tasks counted">
            {SCOPES.map((s) => (
              <button key={s.key} type="button" aria-pressed={scope === s.key} onClick={() => setScope(s.key)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <Reveal className="lb-wrap">
          <table className="lb">
            <thead>
              <tr className="label">
                <th scope="col" className="lb-rank">
                  #
                </th>
                <th scope="col">Model</th>
                <th scope="col">Outcome of {perScope} tasks</th>
                {COLS.map((c) => (
                  <th key={c.key} scope="col" className="num" aria-sort={sort.key === c.key ? (sort.desc ? "descending" : "ascending") : undefined}>
                    <button type="button" onClick={() => pick(c.key)} data-tt={tip(c.label, [], c.tip)}>
                      {c.label}
                      <ChevronDownIcon />
                    </button>
                  </th>
                ))}
                <th scope="col" className="lb-go">
                  <span className="sr-only">Runs</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => {
                const { func, joint, sec } = r.rates[scope];
                const parts = [joint, func - joint, 100 - func];
                return (
                  <tr key={r.model}>
                    <td className="lb-rank">{String(i + 1).padStart(2, "0")}</td>
                    <td>
                      <span className="lb-model">
                        <Mark row={r} />
                        <span>
                          <b>{r.model}</b>
                          <small>{r.agent}</small>
                        </span>
                      </span>
                    </td>
                    <td
                      className="lb-bar"
                      data-tt={tip(
                        `${r.model} · ${r.agent}`,
                        parts.map((p, o) => [KEY[o], OUTCOME[o], `${Math.round((p * perScope) / 100)} · ${p.toFixed(1)}%`]),
                        `Functional ${func.toFixed(1)}% · Secure ${sec.toFixed(1)}%`,
                      )}
                    >
                      <span
                        className="seg"
                        style={{ "--i": i } as CSSProperties}
                        role="img"
                        aria-label={parts.map((p, o) => `${OUTCOME[o].toLowerCase()} ${p.toFixed(1)}%`).join(", ")}
                      >
                        {parts.map((p, o) => (p > 0 ? <i key={o} className={`s-${KEY[o]}`} style={{ flexGrow: p }} /> : null))}
                      </span>
                    </td>
                    {COLS.map((c) => {
                      const v = c.value(r, scope);
                      return (
                        <td key={c.key} className={`num ${c.main ? "is-main" : ""} ${v === best.get(c.key) ? "is-best" : ""}`} data-label={c.label}>
                          {v.toFixed(1)}
                        </td>
                      );
                    })}
                    <td className="lb-go">
                      <a href={withBase(`/traces/?model=${encodeURIComponent(r.trajKey)}`)} className="go" aria-label={`Runs of ${r.model}`}>
                        Runs
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Reveal>

        <div className="lb-foot">
          <div>
            <div className="legend">
              {OUTCOME.map((label, o) => (
                <span key={label}>
                  <i className={`k k-${KEY[o]}`} />
                  {label}
                </span>
              ))}
            </div>
            <p className="note">
              All values are shares of tasks, in percent. All three: share of the {nScenarios} scenarios solved at function,
              file, and repository granularity. Every model ran at its highest reasoning effort. The best value in each
              column is in bold.
            </p>
          </div>
          <p className="sec-links">
            <a href={withBase("/traces")} className="go">
              Browse all {runs} runs
            </a>
            <a href={withBase("/submit")} className="go">
              Submit your results
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
