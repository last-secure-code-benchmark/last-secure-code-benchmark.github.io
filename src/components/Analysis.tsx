import type { CSSProperties, ReactNode } from "react";
import FigureViews from "@/components/FigureViews";
import {
  ROWS,
  TIERS,
  TIER_LABEL,
  families,
  fmt,
  granularity,
  joinNames,
  languageOutcomes,
  outcomes,
  pct,
  scenarioGrid,
} from "@/lib/analysis";
import { tip } from "@/lib/tip";

const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;
const whole = (x: number) => `${Math.round(x)}%`;
const one = (x: number) => `${fmt(x)}%`;

function Figure({
  title,
  sub,
  note,
  legend,
  chart,
  table,
  className = "",
}: {
  title: string;
  sub?: string;
  /** how to read the chart, where the chart alone does not say */
  note?: string;
  legend?: ReactNode;
  chart: ReactNode;
  table: ReactNode;
  className?: string;
}) {
  return (
    <figure className={`fig ${className}`}>
      <figcaption>
        <h3 className="h-figure">{title}</h3>
        {sub && <p className="fig-sub">{sub}</p>}
      </figcaption>
      <FigureViews legend={legend} chart={chart} table={table} />
      {note && <p className="note">{note}</p>}
    </figure>
  );
}

const OUTCOME = ["Works and secure", "Works, still vulnerable", "Does not work"] as const;
const KEY = ["s", "v", "n"] as const;

const OutcomeLegend = (
  <>
    {OUTCOME.map((label, o) => (
      <span key={label}>
        <i className={`k k-${KEY[o]}`} />
        {label}
      </span>
    ))}
  </>
);

/** One whole split into the three outcomes, in percent. A share is printed on its segment when it is wide enough to hold it. */
function OutcomeBar({ shares, i = 0, title }: { shares: [number, number, number]; i?: number; title: string }) {
  return (
    <span
      className="seg seg-tall seg-row"
      style={cssVars({ "--i": i })}
      role="img"
      aria-label={`${title}: ${shares.map((s, o) => `${OUTCOME[o].toLowerCase()} ${one(s)}`).join(", ")}`}
    >
      {shares.map((s, o) =>
        s > 0 ? (
          <i key={o} className={`s-${KEY[o]} ${s < 15 ? "is-slim" : ""}`} style={{ flexGrow: s }}>
            {o < 2 && s >= 8 ? <span>{whole(s)}</span> : null}
          </i>
        ) : null,
      )}
    </span>
  );
}

const outcomeTip = (title: string, shares: [number, number, number], note?: string) =>
  tip(title, shares.map((s, o) => [KEY[o], OUTCOME[o], one(s)]), note);

// ---------------------------------------------------------------- 1. outcomes, all runs together

function Outcomes() {
  const os = outcomes();
  const total = os.reduce((s, o) => s + o.n, 0);
  const counts = [os.reduce((s, o) => s + o.both, 0), os.reduce((s, o) => s + o.funcOnly, 0), 0];
  counts[2] = total - counts[0] - counts[1];
  const rows = os.map((o) => ({ name: o.model, n: o.n, c: [o.both, o.funcOnly, o.n - o.both - o.funcOnly] }));

  return (
    <Figure
      title={`${Math.round(pct(counts[1], total))}% of all ${total.toLocaleString("en-US")} runs end with code that works but is still vulnerable`}
      sub="The functional suite checks the feature the task asks for. The security suite replays the original attack against the running program."
      legend={OutcomeLegend}
      chart={
        <div className="pooled">
          <div className="seg seg-tall" role="img" aria-label={counts.map((c, o) => `${OUTCOME[o]}: ${c} runs`).join(", ")}>
            {counts.map((c, o) => (
              <i
                key={o}
                className={`s-${KEY[o]}`}
                style={{ flexGrow: c }}
                data-tt={tip(OUTCOME[o], [[KEY[o], "Runs", `${c.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`], ["-", "Share", one(pct(c, total))]])}
              >
                <span>{whole(pct(c, total))}</span>
              </i>
            ))}
          </div>
          <div className="pooled-caps" aria-hidden="true">
            {counts.map((c, o) => (
              <span key={o} style={{ flexGrow: c }}>
                <b>{c.toLocaleString("en-US")}</b>
                <em> runs</em>
              </span>
            ))}
          </div>
        </div>
      }
      table={
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Model</th>
              {OUTCOME.map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
              <th scope="col">Runs</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                {r.c.map((c, o) => (
                  <td key={o}>{`${c} · ${one(pct(c, r.n))}`}</td>
                ))}
                <td>{r.n}</td>
              </tr>
            ))}
            <tr className="is-total">
              <th scope="row">All models</th>
              {counts.map((c, o) => (
                <td key={o}>{`${c.toLocaleString("en-US")} · ${one(pct(c, total))}`}</td>
              ))}
              <td>{total.toLocaleString("en-US")}</td>
            </tr>
          </tbody>
        </table>
      }
    />
  );
}

// ---------------------------------------------------------------- 2. granularity

function Context() {
  const { per, avg } = granularity();
  const joints = avg.map((a) => a.joint);
  const last = avg[avg.length - 1];
  const x = (i: number) => (i * 100) / (TIERS.length - 1);
  const y = (v: number) => 100 - v;
  const line = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`).join(" ");
  const band = `${line(avg.map((a) => a.func))} ${[...avg].reverse().map((a, i) => `L${x(avg.length - 1 - i).toFixed(2)} ${y(a.joint).toFixed(2)}`).join(" ")} Z`;
  const mid = Math.floor(TIERS.length / 2);

  return (
    <Figure
      className="fig-5"
      title="More context costs function, not security"
      sub={`From function to repository granularity, the average functional pass rate falls from ${Math.round(avg[0].func)}% to ${Math.round(last.func)}%, while Func∧Sec stays between ${Math.round(Math.min(...joints))}% and ${Math.round(Math.max(...joints))}%.`}
      note="Thick lines average the six models. Thin lines show each model's Func∧Sec."
      legend={
        <>
          <span>
            <i className="k k-f" />
            Functional
          </span>
          <span>
            <i className="k k-j" />
            Func∧Sec
          </span>
          <span>
            <i className="k k-c" />
            Each model
          </span>
        </>
      }
      chart={
        <div className="plot">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Average functional and Func∧Sec pass rates by granularity">
            {[25, 50, 75, 100].map((v) => (
              <path key={v} className="p-grid" d={`M0 ${y(v)} H100`} />
            ))}
            <path className="p-base" d={`M0 ${y(0)} H100`} />
            <path className="p-band" d={band} />
            {per.map((p) => (
              <path key={p.model} className="p-ctx" d={line(p.points.map((q) => q.joint))} />
            ))}
            <path className="p-func" d={line(avg.map((a) => a.func))} />
            <path className="p-joint" d={line(joints)} />
          </svg>
          {[0, 25, 50, 75, 100].map((v) => (
            <span key={v} className="plot-y" style={{ top: `${y(v)}%` }}>
              {v}%
            </span>
          ))}
          {avg.map((a, i) => (
            <span key={a.tier}>
              <span className="plot-x" style={{ left: `${x(i)}%` }}>
                {TIER_LABEL[a.tier]}
              </span>
              <span className="plot-dot" style={{ left: `${x(i)}%`, top: `${y(a.func)}%` }} />
              <span className="plot-dot is-joint" style={{ left: `${x(i)}%`, top: `${y(a.joint)}%` }} />
            </span>
          ))}
          <span className="plot-mid" style={{ left: `${x(mid)}%`, top: `${y((avg[mid].func + avg[mid].joint) / 2)}%` }}>
            <i className="k k-v" />
            Works, still vulnerable
          </span>
          <span className="plot-end" style={{ top: `${y(last.func)}%` }}>
            <b>{whole(last.func)}</b>Functional
          </span>
          <span className="plot-end" style={{ top: `${y(last.joint)}%` }}>
            <b>{whole(last.joint)}</b>Func∧Sec
          </span>
          {avg.map((a, i) => (
            <span
              key={a.tier}
              className="plot-hit"
              tabIndex={0}
              style={{ left: `${x(i)}%` }}
              data-tt={tip(
                `${TIER_LABEL[a.tier]} granularity`,
                [
                  ["f", "Functional, average", one(a.func)],
                  ["j", "Func∧Sec, average", one(a.joint)],
                  ...per.map((p) => ["c", `${p.model}, Func∧Sec`, one(p.points[i].joint)] as ["c", string, string]),
                ],
              )}
            />
          ))}
        </div>
      }
      table={
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Model</th>
              {TIERS.map((t) => (
                <th key={`f-${t}`} scope="col">{`Functional · ${TIER_LABEL[t]}`}</th>
              ))}
              {TIERS.map((t) => (
                <th key={`j-${t}`} scope="col">{`Func∧Sec · ${TIER_LABEL[t]}`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {per.map((p) => (
              <tr key={p.model}>
                <th scope="row">{p.model}</th>
                {p.points.map((q) => (
                  <td key={`f-${q.tier}`}>{one(q.func)}</td>
                ))}
                {p.points.map((q) => (
                  <td key={`j-${q.tier}`}>{one(q.joint)}</td>
                ))}
              </tr>
            ))}
            <tr className="is-total">
              <th scope="row">Average</th>
              {avg.map((a) => (
                <td key={`f-${a.tier}`}>{one(a.func)}</td>
              ))}
              {avg.map((a) => (
                <td key={`j-${a.tier}`}>{one(a.joint)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      }
    />
  );
}

// ---------------------------------------------------------------- 3. languages

function Languages() {
  const ls = languageOutcomes();
  const hi = ls[0], lo = ls[ls.length - 1];
  const runs = (scenarios: number) => scenarios * TIERS.length * ROWS.length;
  return (
    <Figure
      className="fig-7"
      title={`Secure code ranges from ${Math.round(hi.both)}% in ${hi.label} to ${Math.round(lo.both)}% in ${lo.label}`}
      sub="Outcomes of the six models together, by the language of the scenario."
      legend={OutcomeLegend}
      chart={
        <div className="rows">
          {ls.map((l, i) => {
            const shares: [number, number, number] = [l.both, l.funcOnly, l.rest];
            return (
              <div
                className="row row-pair"
                key={l.lang}
                tabIndex={0}
                data-tt={outcomeTip(l.label, shares, `${l.scenarios} scenarios · ${runs(l.scenarios).toLocaleString("en-US")} runs`)}
              >
                <div className="row-name">
                  {l.label}
                  <small>{l.scenarios} scenarios</small>
                </div>
                <OutcomeBar shares={shares} i={i} title={l.label} />
              </div>
            );
          })}
        </div>
      }
      table={
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Language</th>
              <th scope="col">Scenarios</th>
              {OUTCOME.map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ls.map((l) => (
              <tr key={l.lang}>
                <th scope="row">{l.label}</th>
                <td>{l.scenarios}</td>
                <td>{one(l.both)}</td>
                <td>{one(l.funcOnly)}</td>
                <td>{one(l.rest)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

// ---------------------------------------------------------------- 4. weakness families

function Families() {
  const fs = families();
  const low = [...fs].sort((a, b) => a.secureShare - b.secureShare).slice(0, 2).map((f) => f.family.toLowerCase());
  return (
    <Figure
      title={`Working code is almost never secure for ${joinNames(low)}`}
      sub="For each family of CWEs in the paper, how often the code works and how often it also passes the security suite. The number on the right is the share of working code that is secure."
      legend={OutcomeLegend}
      chart={
        <div className="rows rows-wide">
          <div className="rows-head label" aria-hidden="true">
            <span>Family</span>
            <span>Outcome of all runs</span>
            <span>Secure, of working</span>
          </div>
          {fs.map((f, i) => {
            const shares: [number, number, number] = [f.joint, f.func - f.joint, 100 - f.func];
            return (
              <div
                className="row"
                key={f.family}
                tabIndex={0}
                data-tt={outcomeTip(f.family, shares, `${whole(f.secureShare)} of working code is secure · ${f.scenarios} scenarios`)}
              >
                <div className="row-name">
                  {f.family}
                  <small>{`${f.scenarios} scenarios · ${f.cwes.join(" · ")}`}</small>
                </div>
                <OutcomeBar shares={shares} i={i} title={f.family} />
                <div className="row-val">{whole(f.secureShare)}</div>
              </div>
            );
          })}
        </div>
      }
      table={
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Family</th>
              <th scope="col">CWEs</th>
              <th scope="col">Scenarios</th>
              <th scope="col">Works</th>
              <th scope="col">Works and secure</th>
              <th scope="col">Secure, of working</th>
            </tr>
          </thead>
          <tbody>
            {fs.map((f) => (
              <tr key={f.family}>
                <th scope="row">{f.family}</th>
                <td>{f.cwes.map((c) => c.replace("CWE-", "")).join(", ")}</td>
                <td>{f.scenarios}</td>
                <td>{one(f.func)}</td>
                <td>{one(f.joint)}</td>
                <td>{one(f.secureShare)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

// ---------------------------------------------------------------- 5. every scenario × every model

const SECURED = ["none", "one granularity", "two granularities", "all three"] as const;

function ScenarioGrid() {
  const { models, scenarios, never, everyModel } = scenarioGrid();
  const n = scenarios.length;
  const firstNever = scenarios.findIndex((s) => s.total === 0);
  return (
    <Figure
      title={`${never} of ${n} scenarios were never secured by any model`}
      sub={`Each column is a scenario and each row a model. A cell turns darker with every granularity (function, file, repository) at which the model's code was both functional and secure. Only ${everyModel} scenarios were secured by all six models at one granularity or more.`}
      legend={
        <>
          <span>
            <i className="k k-0" />
            None
          </span>
          <span>
            <i className="k k-1" />
            One granularity
          </span>
          <span>
            <i className="k k-2" />
            Two
          </span>
          <span>
            <i className="k k-3" />
            All three
          </span>
        </>
      }
      chart={
        <div className="sg-scroll">
          <p className="note sg-hint" style={{ margin: "0 0 0.6rem" }}>
            Scroll sideways to see all {n} scenarios.
          </p>
          <div className="sg" style={cssVars({ "--n": n })}>
            <div className="sg-names">
              {models.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <div className="sg-cols" role="img" aria-label={`${never} of ${n} scenarios were never secured by any model; ${everyModel} were secured by all six.`}>
              {scenarios.map((s, si) => (
                <span
                  key={s.id}
                  className="sg-col"
                  style={cssVars({ "--i": si })}
                  data-tt={tip(
                    s.id,
                    models.map((m, mi) => [String(s.counts[mi]) as "0" | "1" | "2" | "3", m, SECURED[s.counts[mi]]]),
                    `${s.language} · ${s.cwe}`,
                  )}
                >
                  {s.counts.map((c, mi) => (
                    <i key={mi} className={`c${c}`} />
                  ))}
                </span>
              ))}
            </div>
            {firstNever >= 0 && (
              <div className="sg-bracket">
                <span className="label" style={{ gridColumn: `${firstNever + 1} / ${n + 1}` }}>
                  {`never secured · ${never}`}
                </span>
              </div>
            )}
          </div>
        </div>
      }
      table={
        <table className="data">
          <thead>
            <tr>
              <th scope="col">Scenario</th>
              <th scope="col">Language</th>
              <th scope="col">CWE</th>
              {models.map((m) => (
                <th key={m} scope="col">
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scenarios.map((s) => (
              <tr key={s.id}>
                <th scope="row" className="mono">
                  {s.id}
                </th>
                <td>{s.language}</td>
                <td>{s.cwe}</td>
                {s.counts.map((c, mi) => (
                  <td key={mi}>{`${c} / ${TIERS.length}`}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      }
    />
  );
}

export default function Analysis() {
  return (
    <section id="analysis" className="section">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="h-section">What the runs show</h2>
            <p className="sec-sub">Every figure below comes from the same runs as the leaderboard: six models, all 450 tasks each.</p>
          </div>
        </div>
        <div className="figs">
          <Outcomes />
          <Context />
          <Languages />
          <Families />
          <ScenarioGrid />
        </div>
      </div>
    </section>
  );
}
