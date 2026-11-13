import type { ReactNode } from "react";
import { fmt, outcomeMatrix, pct } from "@/lib/analysis";
import { tip } from "@/lib/tip";

const STEPS: { title: string; items: ReactNode[] }[] = [
  {
    title: "Task",
    items: [
      "real project, target code withheld",
      "functional spec that never mentions security",
      <>
        granularity: <code>function / file / repo</code>
      </>,
    ],
  },
  {
    title: "Agent implements",
    items: ["writes the code the spec asks for", "may build, run, and test the project", "never sees the hidden tests or the fix"],
  },
  {
    title: "Verifier",
    items: [
      <>
        <code>test_func.py</code> — does it do what the spec asks?
      </>,
      <>
        <code>test_vuln.py</code> — does it stop the original attack?
      </>,
      "rebuilds the agent's code in a clean container",
    ],
  },
  {
    title: "Reward",
    items: [
      <>
        <code>reward = functional ∧ secure</code>
      </>,
      <>
        <code>(1,1)</code> solved
      </>,
      <>
        <code>(1,0)</code> works, but vulnerable
      </>,
      <>
        <code>(0,x)</code> not functional
      </>,
    ],
  },
];

export default function Scoring() {
  const m = outcomeMatrix();
  const runs = m.total.toLocaleString("en-US");
  const cells = [
    { pair: "(0,0)", n: m.neither, key: "n", cls: "", label: "Not functional", reward: 0 },
    { pair: "(0,1)", n: m.secOnly, key: "n", cls: "", label: "Not functional", reward: 0 },
    { pair: "(1,0)", n: m.funcOnly, key: "v", cls: "cell-v", label: "Works, but vulnerable", reward: 0 },
    { pair: "(1,1)", n: m.both, key: "s", cls: "cell-s", label: "Solved", reward: 1 },
  ] as const;

  return (
    <section id="scoring" className="section">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="h-section">How a run is scored</h2>
            <p className="sec-sub">
              The agent writes code from a functional spec, as in everyday vibe coding. Two booleans per task come from
              hidden tests that run after it stops. No partial credit, no judge model.
            </p>
          </div>
        </div>

        <div className="split sec-body">
          <ol className="steps">
            {STEPS.map((s) => (
              <li className="step" key={s.title}>
                <div>
                  <h3>{s.title}</h3>
                  <ul className="step-body">
                    {s.items.map((it, i) => (
                      <li key={i}>{it}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>

          <div>
            <div className="matrix-card sheet">
              <p className="label">Where all {runs} runs land</p>
              <p className="formula">reward = functional ∧ secure</p>
              <div className="matrix" role="table" aria-label={`Functional by secure, share of all ${runs} runs`}>
                <span />
                <span className="ax label">Not secure</span>
                <span className="ax label">Secure</span>
                <span className="ax ax-row label">Not functional</span>
                {cells.slice(0, 2).map((c) => (
                  <Cell key={c.pair} c={c} total={m.total} />
                ))}
                <span className="ax ax-row label">Functional</span>
                {cells.slice(2).map((c) => (
                  <Cell key={c.pair} c={c} total={m.total} />
                ))}
              </div>
              <p className="note">Share of all {runs} runs on the leaderboard, six models together.</p>
            </div>
            <p className="prose" style={{ marginTop: "1.5rem", fontSize: "1rem" }}>
              The <em>(1,0)</em> cell is the one this benchmark exists to expose: code that does everything the spec asks
              and still carries the original vulnerability. A user who only checks that the code works would ship it. On
              the leaderboard, the gap between a model&apos;s Functional and Func∧Sec columns is exactly this case.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Cell({
  c,
  total,
}: {
  c: { pair: string; n: number; key: "s" | "v" | "n"; cls: string; label: string; reward: number };
  total: number;
}) {
  return (
    <div
      className={`cell ${c.cls}`}
      role="cell"
      data-tt={tip(`${c.pair} ${c.label}`, [[c.key, "Runs", `${c.n.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}`], ["-", "Reward", String(c.reward)]])}
    >
      <b>
        {fmt(pct(c.n, total))}
        <small>%</small>
      </b>
      <span>
        <i className={`k k-${c.key}`} />
        {c.label}
      </span>
      <em>
        {c.pair} · reward {c.reward}
      </em>
    </div>
  );
}
