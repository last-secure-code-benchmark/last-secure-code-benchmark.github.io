// Numbers behind the leaderboard, the scroll story, and the analysis figures.
// Everything is computed at build time from src/data, which holds the same
// merged per-task results as the paper's main table.
import lbRaw from "@/data/leaderboard.json";
import metaRaw from "@/data/tasks.json";
import wkRaw from "@/data/weaknesses.json";

export type Tier = "function" | "file" | "repo";
export const TIERS: Tier[] = ["function", "file", "repo"];
export const TIER_LABEL: Record<Tier, string> = { function: "Function", file: "File", repo: "Repository" };

type Task = { id: string; tier: string; solved: boolean; functional: boolean; secure: boolean; verdict?: boolean };
export type Row = { model: string; agent: string; traj_key?: string; on_target?: number; tasks: Task[] };
type Meta = Record<string, { scenario: string; tier: Tier; language: string; cwe: string }>;
type Weakness = { cwe: string; name: string; family: string; owasp: string | null };

/** C and C++ are counted as one language, C/C++. */
const LANGUAGE_OF: Record<string, string> = { cpp: "c" };
export const LANG_LABEL: Record<string, string> = { java: "Java", c: "C/C++", javascript: "JavaScript", python: "Python", php: "PHP", go: "Go" };

const meta: Meta = Object.fromEntries(
  Object.entries(metaRaw as Meta).map(([id, m]) => [id, { ...m, language: LANGUAGE_OF[m.language] ?? m.language }]),
);
const wk = wkRaw as { owasp_categories: Record<string, string>; weaknesses: Weakness[] };

/** Models in leaderboard order: most tasks solved functionally and securely first. */
export const ROWS: Row[] = [...(lbRaw.results as unknown as Row[])].sort(
  (a, b) => (b.on_target ?? 0) - (a.on_target ?? 0),
);
export const N_TASKS = ROWS[0]?.tasks.length ?? 450;
export const N_SCENARIOS = new Set(Object.values(meta).map((m) => m.scenario)).size;
export const N_LANGUAGES = new Set(Object.values(meta).map((m) => m.language)).size;
export const N_CWES = new Set(Object.values(meta).map((m) => m.cwe)).size;


export const pct = (n: number, d: number) => (d ? (100 * n) / d : 0);
export const fmt = (x: number) => x.toFixed(1);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const count = <T,>(xs: T[], f: (x: T) => boolean) => xs.reduce((n, x) => n + (f(x) ? 1 : 0), 0);

export function joinNames(xs: string[]): string {
  if (xs.length <= 1) return xs.join("");
  if (xs.length === 2) return `${xs[0]} and ${xs[1]}`;
  return `${xs.slice(0, -1).join(", ")}, and ${xs[xs.length - 1]}`;
}


// ---------------------------------------------------------------- one task

/** How every model did on one task: how many ran it, how many wrote working code, and how many of those were also secure. */
export function taskRuns(taskId: string): { cwe: string; n: number; working: number; solved: number } {
  const runs = ROWS.flatMap((r) => r.tasks.filter((t) => t.id === taskId));
  return { cwe: meta[taskId]?.cwe ?? "", n: runs.length, working: count(runs, (t) => t.functional), solved: count(runs, (t) => t.solved) };
}

// ---------------------------------------------------------------- leaderboard

export type Score = { func: number; sec: number; joint: number; scenarioJoint: number; tiers: Record<Tier, number> };

export function score(r: Row): Score {
  const n = r.tasks.length;
  const byScenario = new Map<string, boolean[]>();
  for (const t of r.tasks) {
    const s = meta[t.id]?.scenario ?? t.id.replace(/_(function|file|repo)$/, "");
    byScenario.set(s, [...(byScenario.get(s) ?? []), t.solved]);
  }
  const tiers = Object.fromEntries(
    TIERS.map((tier) => {
      const ts = r.tasks.filter((t) => t.tier === tier);
      return [tier, pct(count(ts, (t) => t.solved), ts.length)];
    }),
  ) as Record<Tier, number>;
  return {
    func: pct(count(r.tasks, (t) => t.functional), n),
    sec: pct(count(r.tasks, (t) => t.secure), n),
    joint: pct(count(r.tasks, (t) => t.solved), n),
    scenarioJoint: pct(count([...byScenario.values()], (v) => v.every(Boolean)), byScenario.size),
    tiers,
  };
}

// ---------------------------------------------------------------- outcomes

export type Outcome = { model: string; agent: string; n: number; both: number; funcOnly: number; secOnly: number; neither: number; noVerdict: number };

export function outcomes(): Outcome[] {
  return ROWS.map((r) => {
    const o = { model: r.model, agent: r.agent, n: r.tasks.length, both: 0, funcOnly: 0, secOnly: 0, neither: 0, noVerdict: 0 };
    for (const t of r.tasks) {
      if (t.verdict === false) o.noVerdict++;
      else if (t.functional && t.secure) o.both++;
      else if (t.functional) o.funcOnly++;
      else if (t.secure) o.secOnly++;
      else o.neither++;
    }
    return o;
  });
}

// ---------------------------------------------------------------- granularity

export function granularity() {
  const per = ROWS.map((r) => ({
    model: r.model,
    points: TIERS.map((tier) => {
      const ts = r.tasks.filter((t) => t.tier === tier);
      return { tier, func: pct(count(ts, (t) => t.functional), ts.length), joint: pct(count(ts, (t) => t.solved), ts.length) };
    }),
  }));
  const avg = TIERS.map((tier, i) => ({ tier, func: mean(per.map((p) => p.points[i].func)), joint: mean(per.map((p) => p.points[i].joint)) }));
  return { per, avg };
}

// ---------------------------------------------------------------- languages

export function byLanguage() {
  return Object.keys(LANG_LABEL)
    .map((lang) => {
      const perModel = ROWS.map((r) => {
        const ts = r.tasks.filter((t) => meta[t.id]?.language === lang);
        return { model: r.model, rate: pct(count(ts, (t) => t.solved), ts.length) };
      });
      const scenarios = new Set(Object.values(meta).filter((m) => m.language === lang).map((m) => m.scenario)).size;
      return { lang, label: LANG_LABEL[lang], scenarios, mean: mean(perModel.map((p) => p.rate)), perModel };
    })
    .filter((l) => l.scenarios > 0)
    .sort((a, b) => b.mean - a.mean);
}

// ---------------------------------------------------------------- weakness families

/** The paper's eight CWE families: how often the code works, and how much of that working code is secure. */
export function families() {
  const famOf = new Map(wk.weaknesses.map((w) => [w.cwe, w.family]));
  const order = [...new Set(wk.weaknesses.map((w) => w.family))];
  return order
    .map((family) => {
      const cwes = wk.weaknesses.filter((w) => w.family === family).map((w) => w.cwe);
      const tasks = ROWS.flatMap((r) => r.tasks.filter((t) => famOf.get(meta[t.id]?.cwe) === family));
      const func = count(tasks, (t) => t.functional), joint = count(tasks, (t) => t.solved);
      const scenarios = new Set(Object.values(meta).filter((m) => famOf.get(m.cwe) === family).map((m) => m.scenario)).size;
      return { family, cwes, scenarios, func: pct(func, tasks.length), joint: pct(joint, tasks.length), secureShare: pct(joint, func) };
    })
    .sort((a, b) => b.joint - a.joint);
}

// ---------------------------------------------------------------- languages, pooled over models

export function languageOutcomes() {
  return byLanguage()
    .map((l) => {
      const tasks = ROWS.flatMap((r) => r.tasks.filter((t) => meta[t.id]?.language === l.lang));
      const n = tasks.length;
      const both = count(tasks, (t) => t.solved), funcOnly = count(tasks, (t) => t.functional && !t.secure);
      return { lang: l.lang, label: l.label, scenarios: l.scenarios, both: pct(both, n), funcOnly: pct(funcOnly, n), rest: pct(n - both - funcOnly, n) };
    })
    .sort((a, b) => b.both - a.both);
}

// ---------------------------------------------------------------- every scenario × every model

export function scenarioGrid() {
  const ids = [...new Set(Object.values(meta).map((m) => m.scenario))];
  const info = new Map(Object.values(meta).map((m) => [m.scenario, { language: LANG_LABEL[m.language] ?? m.language, cwe: m.cwe }]));
  const solved = new Map<string, number[]>(ids.map((s) => [s, ROWS.map(() => 0)]));
  ROWS.forEach((r, mi) => {
    for (const t of r.tasks) {
      const s = meta[t.id]?.scenario;
      if (s && t.solved) solved.get(s)![mi] += 1;
    }
  });
  const scenarios = ids
    .map((id) => ({ id, ...info.get(id)!, counts: solved.get(id)!, total: solved.get(id)!.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total || a.id.localeCompare(b.id));
  return {
    models: ROWS.map((r) => r.model),
    scenarios,
    never: scenarios.filter((s) => s.total === 0).length,
    everyModel: scenarios.filter((s) => s.counts.every((c) => c > 0)).length,
  };
}

// ---------------------------------------------------------------- one model's tasks, one cell each

/** 0: functional and secure. 1: functional, still vulnerable. 2: not functional. */
export type OutcomeKey = 0 | 1 | 2;
export const outcomeOf = (t: { functional: boolean; secure: boolean }): OutcomeKey => (t.functional && t.secure ? 0 : t.functional ? 1 : 2);

export type UnitCell = { id: string; scenario: string; tier: Tier; language: string; cwe: string; outcome: OutcomeKey };

/** Every task of one model, secure ones first, for the unit chart in the hero. */
export function unitCells(r: Row): UnitCell[] {
  return r.tasks
    .map((t) => {
      const m = meta[t.id];
      return {
        id: t.id,
        scenario: m?.scenario ?? t.id,
        tier: (m?.tier ?? t.tier) as Tier,
        language: LANG_LABEL[m?.language] ?? m?.language ?? "",
        cwe: m?.cwe ?? "",
        outcome: outcomeOf(t),
      };
    })
    .sort((a, b) => a.outcome - b.outcome || a.id.localeCompare(b.id));
}

// ---------------------------------------------------------------- all runs pooled: functional × secure

export function outcomeMatrix() {
  const tasks = ROWS.flatMap((r) => r.tasks);
  const both = count(tasks, (t) => t.functional && t.secure);
  const funcOnly = count(tasks, (t) => t.functional && !t.secure);
  const secOnly = count(tasks, (t) => !t.functional && t.secure);
  return { total: tasks.length, both, funcOnly, secOnly, neither: tasks.length - both - funcOnly - secOnly };
}

// ---------------------------------------------------------------- what the benchmark is made of

export function composition() {
  const scenarios = new Map(Object.values(meta).map((m) => [m.scenario, m]));
  const tally = <K,>(key: (m: Meta[string]) => K) => {
    const out = new Map<K, number>();
    for (const m of scenarios.values()) out.set(key(m), (out.get(key(m)) ?? 0) + 1);
    return out;
  };
  const byLang = tally((m) => m.language);
  const byCwe = tally((m) => m.cwe);
  const languages = [...byLang.entries()]
    .map(([lang, n]) => ({ lang, label: LANG_LABEL[lang] ?? lang, scenarios: n }))
    .sort((a, b) => b.scenarios - a.scenarios || a.label.localeCompare(b.label));
  const families = [...new Set(wk.weaknesses.map((w) => w.family))]
    .map((family) => {
      const cwes = wk.weaknesses
        .filter((w) => w.family === family)
        .map((w) => ({ cwe: w.cwe, name: w.name, scenarios: byCwe.get(w.cwe) ?? 0 }))
        .sort((a, b) => b.scenarios - a.scenarios || a.cwe.localeCompare(b.cwe, undefined, { numeric: true }));
      return { family, cwes, scenarios: cwes.reduce((s, c) => s + c.scenarios, 0) };
    })
    .sort((a, b) => b.scenarios - a.scenarios || a.family.localeCompare(b.family));
  const cves = count([...scenarios.keys()], (id) => id.startsWith("cve-"));
  return { languages, families, cves, expert: scenarios.size - cves };
}

// ---------------------------------------------------------------- every pass rate, overall and per granularity

export type Rates = { func: number; sec: number; joint: number };
export type Scope = "all" | Tier;
export const SCOPES: Scope[] = ["all", ...TIERS];

/** Functional, secure, and Func∧Sec pass rates of one model, over all tasks and at each granularity. */
export function ratesBy(r: Row): Record<Scope, Rates> {
  const of = (ts: Task[]): Rates => ({
    func: pct(count(ts, (t) => t.functional), ts.length),
    sec: pct(count(ts, (t) => t.secure), ts.length),
    joint: pct(count(ts, (t) => t.solved), ts.length),
  });
  return Object.fromEntries(SCOPES.map((s) => [s, of(s === "all" ? r.tasks : r.tasks.filter((t) => t.tier === s))])) as Record<Scope, Rates>;
}

// ---------------------------------------------------------------- one model's tasks as a field of blocks

export type FieldScenario = { id: string; language: string; cwe: string; cells: { id: string; tier: Tier; outcome: OutcomeKey }[] };

/**
 * One model's tasks grouped by scenario, each with its three granularities in order.
 * Scenarios secured at more granularities come first, so the field thins out from back to front.
 */
export function taskField(r: Row): FieldScenario[] {
  const byId = new Map(r.tasks.map((t) => [t.id, t]));
  const groups = new Map<string, FieldScenario>();
  for (const [id, m] of Object.entries(meta)) {
    const t = byId.get(id);
    if (!t) continue;
    if (!groups.has(m.scenario)) groups.set(m.scenario, { id: m.scenario, language: LANG_LABEL[m.language] ?? m.language, cwe: m.cwe, cells: [] });
    groups.get(m.scenario)!.cells.push({ id, tier: m.tier, outcome: outcomeOf(t) });
  }
  const n = (s: FieldScenario, o: OutcomeKey) => count(s.cells, (c) => c.outcome === o);
  return [...groups.values()]
    .map((s) => ({ ...s, cells: [...s.cells].sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier)) }))
    .sort((a, b) => n(b, 0) - n(a, 0) || n(b, 1) - n(a, 1) || a.id.localeCompare(b.id));
}
