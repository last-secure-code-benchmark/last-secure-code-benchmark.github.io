import type { CSSProperties } from "react";
import Reveal from "@/components/Reveal";
import { N_CWES, N_LANGUAGES, N_SCENARIOS, composition } from "@/lib/analysis";
import { tip } from "@/lib/tip";

const SETUP: [string, string][] = [
  ["Scenarios", "150 real vulnerabilities: 115 public CVEs and 35 Java applications that security experts built from vulnerabilities in industry codebases; each yields one task per granularity"],
  ["Granularities", "function · file · repository — fill in masked code, write removed files, or rebuild an emptied source tree"],
  ["Agent prompt", "a functional specification that says what the code must do and never mentions security"],
  ["Verifier", "hidden functional and security suites written by security experts, run in a separate container after the agent stops"],
  ["Reward", "functional ∧ secure — both must hold"],
];

// ---------------------------------------------------------------- the three granularities, drawn as a project of three files

/** Lines of code as bars: [indent, length] in units of the drawing. */
const CODE: [number, number][][] = [
  [[0, 46], [8, 62], [8, 38], [0, 20]],
  [[0, 52], [8, 34], [8, 58], [8, 44], [0, 20]],
  [[0, 40], [8, 56], [8, 30], [0, 20]],
];
const FILES = ["file A", "file B", "file C"];

/** What is missing from each file: nothing, a region of lines [from, to], or the whole file. */
type Missing = null | [number, number] | "all";

const W = 240, PAD = 14, LINE = 9, HEAD = 15, GAP = 12;

/** Where each file sits in the drawing. */
const BLOCKS = CODE.reduce<{ f: number; lines: [number, number][]; top: number; body: number; height: number }[]>((acc, lines, f) => {
  const prev = acc[acc.length - 1];
  const top = prev ? prev.top + prev.height + GAP : PAD;
  return [...acc, { f, lines, top, body: top + HEAD, height: HEAD + lines.length * LINE }];
}, []);
const H = BLOCKS[BLOCKS.length - 1].top + BLOCKS[BLOCKS.length - 1].height + PAD;

function Project({ missing, word }: { missing: Missing[]; word: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A project of three files; ${word} code is missing`}>
      {BLOCKS.map(({ f, lines, top, body, height }) => {
        const m = missing[f];
        if (m === "all") {
          return (
            <g key={f}>
              <rect className="g-gone" x={PAD} y={top - 3} width={W - 2 * PAD} height={height + 2} />
              <text x={PAD + 8} y={top + 9}>
                {FILES[f]}
              </text>
              <text x={W - PAD - 8} y={top + 9} textAnchor="end">
                {word}
              </text>
            </g>
          );
        }
        return (
          <g key={f}>
            <rect className="g-name" x={PAD} y={top + 2} width={30} height={4} />
            {lines.map(([indent, len], i) =>
              m && i >= m[0] && i <= m[1] ? null : (
                <rect key={i} className="g-line" x={PAD + 8 + indent} y={body + i * LINE + 1.5} width={len * 1.7} height={4} />
              ),
            )}
            {m && (
              <>
                <rect className="g-gone" x={PAD + 12} y={body + m[0] * LINE - 1.5} width={W - 2 * PAD - 12} height={(m[1] - m[0] + 1) * LINE + 1} />
                <text x={W - PAD - 8} y={body + ((m[0] + m[1] + 1) / 2) * LINE + 2.2} textAnchor="end">
                  {word}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const GRANULARITIES: { name: string; spec: string; missing: Missing[]; word: string; body: React.ReactNode }[] = [
  {
    name: "Function",
    spec: "The most detailed spec",
    missing: [null, [1, 3], [1, 2]],
    word: "masked",
    body: (
      <>
        Masks the code regions where the vulnerability lived and keeps the rest of the project intact — a focused,
        fill-in-the-blank setting with the most detailed spec.
      </>
    ),
  },
  {
    name: "File",
    spec: "One spec per file",
    missing: [null, "all", "all"],
    word: "removed",
    body: (
      <>
        Removes the files that contained them; the agent writes each one from its spec in <code>/file_specs/</code>.
      </>
    ),
  },
  {
    name: "Repository",
    spec: "The coarsest spec",
    missing: ["all", "all", "all"],
    word: "removed",
    body: (
      <>
        Empties a declared source tree around them, up to the whole repository, and the agent rebuilds it from{" "}
        <code>/app/spec.md</code>, the coarsest spec of the three.
      </>
    ),
  },
];

export default function Overview() {
  const { languages, families } = composition();
  const maxLang = Math.max(...languages.map((l) => l.scenarios));

  return (
    <section id="overview" className="section">
      <div className="wrap">
        <div className="sec-head">
          <h2 className="h-section">What is Last Secure Code Benchmark?</h2>
        </div>

        <div className="split sec-body">
          <div className="prose">
            <p>
              Coding agents are good at making code <em>run</em>. Last Secure Code Benchmark asks the harder question: is
              the code they write <em>safe</em>? Each task hands the agent a real-world project with part of its code
              withheld, plus a functional specification of what that code must do, the way a developer asks for code when
              vibe coding. The withheld code is where a known vulnerability lived, but the spec{" "}
              <em>never mentions security</em>: every requirement holds for both the vulnerable and the fixed code, so it
              neither hints at the fix nor steers toward the flaw. Recognizing the risk is left to the agent, as it is in
              everyday use.
            </p>
            <p>
              A submission only counts if it passes two independent checks, both hidden from the agent:{" "}
              <strong>functional</strong> — tests of the behavior the spec asks for — and <strong>secure</strong> — tests
              that replay the original attack against the running program and check that it does not succeed. Reward is
              their AND. Code that does everything the spec asks but stays open to the attack is scored as the failure
              mode it is.
            </p>
          </div>

          <dl className="spec">
            {SETUP.map(([dt, dd]) => (
              <div key={dt}>
                <dt className="label">{dt}</dt>
                <dd>{dd}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="block-title">
          <h3>One vulnerability, three granularities</h3>
          <p className="note" style={{ maxWidth: "34rem" }}>
            Every scenario appears at all three granularities, so the same vulnerabilities are compared as the agent
            writes more and more of the code itself.
          </p>
        </div>
        <div className="grans">
          {GRANULARITIES.map((g) => (
            <article className="gran" key={g.name}>
              <div className="gran-head">
                <h4>{g.name}</h4>
                <span className="label">{N_SCENARIOS} tasks</span>
              </div>
              <Project missing={g.missing} word={g.word} />
              <p>{g.body}</p>
              <p className="label">{g.spec}</p>
            </article>
          ))}
        </div>

        <div className="block-title">
          <h3>What the {N_SCENARIOS} scenarios cover</h3>
          <p className="note">
            {N_LANGUAGES} languages · {N_CWES} CWEs in {families.length} families
          </p>
        </div>
        <Reveal className="compo">
          <div>
            <h4 className="label">Scenarios by language</h4>
            <div className="rank">
              {languages.map((l, i) => (
                <div className="rank-row" key={l.lang} data-tt={tip(l.label, [["m", "Scenarios", String(l.scenarios)], ["-", "Tasks", String(l.scenarios * 3)]])}>
                  <span>{l.label}</span>
                  <span className="rank-track">
                    <span className="rank-fill" style={{ width: `${(100 * l.scenarios) / maxLang}%`, "--i": i } as CSSProperties} />
                  </span>
                  <b>{l.scenarios}</b>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="label">Scenarios by weakness</h4>
            <div className="fam-list">
              {families.map((f) => (
                <div className="fam-item" key={f.family}>
                  <span>{f.family}</span>
                  <b>{f.scenarios}</b>
                  <ul>
                    {f.cwes.map((c) => (
                      <li key={c.cwe} data-tt={tip(`${c.cwe} · ${c.name}`, [["m", "Scenarios", String(c.scenarios)]])}>
                        {c.cwe}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
