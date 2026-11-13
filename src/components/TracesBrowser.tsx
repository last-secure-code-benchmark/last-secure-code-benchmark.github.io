"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState, type CSSProperties } from "react";
import Verdict from "@/components/Verdict";
import { catalogUrl, tracePageHref } from "@/lib/traces";
import { tip } from "@/lib/tip";
import type { CatalogEntry, Tier } from "@/lib/types";

type TierFilter = "all" | Tier;
type OutcomeFilter = "all" | "reward" | "func-failed" | "sec-failed";
type SortKey = "task" | "time" | "turns";
type GroupKey = "none" | "tier" | "outcome";

const TIERS: Tier[] = ["function", "file", "repo"];
const OUTCOMES: Exclude<OutcomeFilter, "all">[] = ["reward", "sec-failed", "func-failed"];

const TIER_LABEL: Record<string, string> = { function: "Function", file: "File", repo: "Repository" };

function outcomeOf(e: CatalogEntry): Exclude<OutcomeFilter, "all"> {
  if (e.reward === 1) return "reward";
  if (!e.functional) return "func-failed";
  return "sec-failed";
}

const OUTCOME_LABEL: Record<OutcomeFilter, string> = {
  all: "All",
  reward: "Solved",
  "sec-failed": "Works, still vulnerable",
  "func-failed": "Does not work",
};

/** The colour key of each outcome, as everywhere else on the site. */
const OUTCOME_KEY: Record<Exclude<OutcomeFilter, "all">, "s" | "v" | "n"> = {
  reward: "s",
  "sec-failed": "v",
  "func-failed": "n",
};

/* ---------------- granularity × outcome; a click sets both filters -------- */

function Matrix({
  catalog,
  tier,
  outcome,
  onPick,
}: {
  catalog: CatalogEntry[];
  tier: TierFilter;
  outcome: OutcomeFilter;
  onPick: (t: TierFilter, o: OutcomeFilter) => void;
}) {
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of catalog) {
      const k = `${e.tier}|${outcomeOf(e)}`;
      m.set(k, (m.get(k) || 0) + 1);
    }
    return m;
  }, [catalog]);

  const max = Math.max(1, ...counts.values());

  return (
    <>
      <div className="xtab">
        <span />
        {OUTCOMES.map((o) => (
          <span key={o} className="label is-col">
            <i className={`k k-${OUTCOME_KEY[o]}`} />
            {OUTCOME_LABEL[o]}
          </span>
        ))}
        {TIERS.map((t) => (
          <Fragment key={t}>
            <span className="label">{TIER_LABEL[t]}</span>
            {OUTCOMES.map((o) => {
              const n = counts.get(`${t}|${o}`) || 0;
              const active = tier === t && outcome === o;
              return (
                <button
                  key={`${t}|${o}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPick(active ? "all" : t, active ? "all" : o)}
                  style={{ "--w": Math.round((n / max) * 14) } as CSSProperties}
                  data-tt={tip(`${TIER_LABEL[t]} · ${OUTCOME_LABEL[o]}`, [[OUTCOME_KEY[o], "Runs", n.toLocaleString("en-US")]], active ? "Select to clear the filter" : "Select to filter the list")}
                >
                  {n ? n.toLocaleString("en-US") : "·"}
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>
      <p className="note xtab-note">Granularity × outcome. Select a cell to filter the list, and again to clear it.</p>
    </>
  );
}

/* ---------------- the browser --------------------------------------------- */

export default function TracesBrowser() {
  const [catalog, setCatalog] = useState<CatalogEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [model, setModel] = useState<string>("all");
  const [tier, setTier] = useState<TierFilter>("all");
  const [outcome, setOutcome] = useState<OutcomeFilter>("all");
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("task");
  const [groupKey, setGroupKey] = useState<GroupKey>("tier");

  useEffect(() => {
    fetch(catalogUrl)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((c: CatalogEntry[]) => {
        setCatalog(c);
        // ?model=<run key or model name> opens the list on one model, as the leaderboard links do
        const wanted = new URLSearchParams(window.location.search).get("model");
        const hit = wanted && c.find((e) => e.traj_key === wanted || e.model === wanted);
        if (hit) setModel(hit.model || "?");
      })
      .catch(() => {
        setCatalog([]);
        setFailed(true);
      });
  }, []);

  const models = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of catalog || []) m.set(e.model || "?", (m.get(e.model || "?") || 0) + 1);
    return [...m.keys()];
  }, [catalog]);

  // the figures above the list follow the model filter, so they always describe one consistent set of runs
  const scoped = useMemo(() => (catalog || []).filter((e) => model === "all" || (e.model || "?") === model), [catalog, model]);

  const stats = useMemo(() => {
    let reward = 0, funcFailed = 0, secFailed = 0;
    for (const e of scoped) {
      const o = outcomeOf(e);
      if (o === "reward") reward++;
      else if (o === "func-failed") funcFailed++;
      else secFailed++;
    }
    return { total: scoped.length, reward, funcFailed, secFailed };
  }, [scoped]);

  const filtered = useMemo(() => {
    const xs = scoped.filter(
      (e) =>
        (tier === "all" || e.tier === tier) &&
        (outcome === "all" || outcomeOf(e) === outcome) &&
        (!q || e.task.toLowerCase().includes(q.toLowerCase())),
    );
    return [...xs].sort((a, b) => {
      if (sortKey === "time") return (b.time_min || 0) - (a.time_min || 0);
      if (sortKey === "turns") return (b.n_turns || 0) - (a.n_turns || 0);
      return a.task.localeCompare(b.task) || (a.model || "").localeCompare(b.model || "");
    });
  }, [scoped, tier, outcome, q, sortKey]);

  const groups = useMemo(() => {
    if (groupKey === "none") return [["", filtered] as [string, CatalogEntry[]]];
    const keyOf = (e: CatalogEntry) => (groupKey === "tier" ? TIER_LABEL[e.tier || ""] || "?" : OUTCOME_LABEL[outcomeOf(e)]);
    const order = groupKey === "tier" ? TIERS.map((t) => TIER_LABEL[t]) : OUTCOMES.map((o) => OUTCOME_LABEL[o]);
    const m = new Map<string, CatalogEntry[]>();
    for (const e of filtered) {
      const k = keyOf(e);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(e);
    }
    return [...m.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
  }, [filtered, groupKey]);

  const hasFilter = model !== "all" || tier !== "all" || outcome !== "all" || q !== "";
  const clearFilters = () => {
    setModel("all");
    setTier("all");
    setOutcome("all");
    setQ("");
  };
  const num = (v: number) => (catalog == null ? "…" : v.toLocaleString("en-US"));

  const pill = <T extends string>(value: T, current: T, set: (v: T) => void, label: string) => (
    <button key={value} type="button" className="pill" aria-pressed={current === value} onClick={() => set(value)}>
      {label}
    </button>
  );

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
        <div className="panel tiles">
          <div className="tile">
            <b>{num(stats.total)}</b>
            <span className="label">Runs</span>
          </div>
          <div className="tile">
            <b>{num(stats.reward)}</b>
            <span className="label">
              <i className="k k-s" />
              Solved
            </span>
          </div>
          <div className="tile">
            <b>{catalog == null ? "…" : stats.total ? `${((stats.reward / stats.total) * 100).toFixed(1)}%` : "—"}</b>
            <span className="label">Func∧Sec</span>
          </div>
          <div className="tile">
            <b>{num(stats.secFailed)}</b>
            <span className="label">
              <i className="k k-v" />
              Still vulnerable
            </span>
          </div>
          <div className="tile">
            <b>{num(stats.funcFailed)}</b>
            <span className="label">
              <i className="k k-n" />
              Do not work
            </span>
          </div>
          <div className="tile">
            <b>{catalog == null ? "…" : model === "all" ? models.length : 1}</b>
            <span className="label">{model === "all" ? "Models" : "Model"}</span>
          </div>
        </div>
        <div className="panel">
          {catalog == null ? (
            <p className="viewer-msg">Loading the runs…</p>
          ) : (
            <Matrix
              catalog={scoped}
              tier={tier}
              outcome={outcome}
              onPick={(t, o) => {
                setTier(t);
                setOutcome(o);
              }}
            />
          )}
        </div>
      </div>

      <div className="filters">
        {models.length > 1 && (
          <div className="filter-row">
            <span className="label">Model</span>
            {pill("all", model, setModel, "All")}
            {models.map((m) => pill(m, model, setModel, m))}
          </div>
        )}
        <div className="filter-row">
          <span className="label">Granularity</span>
          {pill<TierFilter>("all", tier, setTier, "All")}
          {TIERS.map((t) => pill<TierFilter>(t, tier, setTier, TIER_LABEL[t]))}
        </div>
        <div className="filter-row">
          <span className="label">Outcome</span>
          {pill<OutcomeFilter>("all", outcome, setOutcome, "All")}
          {OUTCOMES.map((o) => pill<OutcomeFilter>(o, outcome, setOutcome, OUTCOME_LABEL[o]))}
        </div>
        <div className="filter-row">
          <span className="label">Task</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by task name"
            aria-label="Filter by task name"
            className="field"
          />
          <span className="label is-inline">Group</span>
          {pill<GroupKey>("tier", groupKey, setGroupKey, "Granularity")}
          {pill<GroupKey>("outcome", groupKey, setGroupKey, "Outcome")}
          {pill<GroupKey>("none", groupKey, setGroupKey, "None")}
          <span className="label is-inline">Sort</span>
          {pill<SortKey>("task", sortKey, setSortKey, "Name")}
          {pill<SortKey>("time", sortKey, setSortKey, "Time")}
          {pill<SortKey>("turns", sortKey, setSortKey, "Turns")}
          <span className="note" style={{ marginLeft: "auto" }}>
            {catalog == null ? "Loading…" : `${filtered.length.toLocaleString("en-US")} of ${catalog.length.toLocaleString("en-US")} runs`}
            {hasFilter && (
              <button type="button" className="text-btn" style={{ marginLeft: "0.75rem" }} onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </span>
        </div>
      </div>

      <div className="panel runs">
        <div className="runs-scroll">
          {catalog != null && filtered.length === 0 && (
            <div className="empty">
              <p>{failed ? "The list of runs could not be loaded." : "No runs match the current filters."}</p>
              {!failed && (
                <button type="button" className="text-btn" style={{ marginTop: "0.5rem" }} onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          )}
          {catalog == null && <p className="empty">Loading the runs…</p>}
          {groups.map(([g, xs]) => (
            <div key={g || "__flat"}>
              {g && xs.length > 0 && (
                <div className="runs-group label">
                  {g} · {xs.length.toLocaleString("en-US")}
                </div>
              )}
              {xs.map((e) => (
                <Link key={`${e.traj_key}/${e.task}`} href={tracePageHref(e.traj_key, e.task)} prefetch={false} className="run">
                  <span className="fs">
                    <Verdict label="F" value={!!e.functional} />
                    <Verdict label="S" value={!!e.secure} />
                  </span>
                  <span className="run-id">{e.task}</span>
                  {model === "all" && e.model && <span className="note">{e.model}</span>}
                  {e.exit_reason && <span className="verdict verdict-warn">{e.exit_reason}</span>}
                  <span className="run-meta">
                    {e.time_min != null && `${e.time_min.toFixed(1)} min`}
                    {e.time_min != null && e.n_turns != null && " · "}
                    {e.n_turns != null && `${e.n_turns} turns`}
                  </span>
                  <span className="run-go" aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
