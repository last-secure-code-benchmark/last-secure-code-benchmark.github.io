import IsoField, { REF } from "@/components/IsoField";
import { BoxIcon, GitHubIcon, ListIcon, PaperIcon } from "@/components/icons";
import { N_CWES, N_LANGUAGES, N_SCENARIOS, N_TASKS, ROWS, TIER_LABEL, composition, fmt, pct, taskField } from "@/lib/analysis";
import { withBase } from "@/lib/base";
import { LINKS } from "@/lib/links";

const OUTCOME = ["Works and secure", "Works, still vulnerable", "Does not work"] as const;
const KEY = ["s", "v", "n"] as const;

const ORGS = [
  { logo: "/brand/qwen.png", name: "Qwen Team, Alibaba Token Hub, Alibaba Group" },
  { logo: "/brand/aliyun-mark.png", name: "Cloud Safety and Security, Alibaba Cloud, Alibaba Group" },
  { logo: "/brand/nus.png", name: "National University of Singapore" },
];

export default function Hero() {
  const best = ROWS[0];
  const field = taskField(best);
  const cells = field.flatMap((s) => s.cells);
  const counts = [0, 1, 2].map((o) => cells.filter((c) => c.outcome === o).length);
  const n = cells.length;
  const { cves } = composition();

  const facts: [string, string][] = [
    [String(N_TASKS), "tasks"],
    [String(N_SCENARIOS), "real vulnerabilities"],
    [String(cves), "CVEs"],
    [String(N_CWES), "CWEs"],
    [String(N_LANGUAGES), "languages"],
    [String(Object.keys(TIER_LABEL).length), "granularities"],
  ];

  return (
    <section className="hero" id="top">
      <div className="wrap">
        <h1 className="title">
          Last <span className="hl">Secure</span> Code Benchmark
        </h1>

        <div className="hero-grid">
          <div className="hero-copy">
            <div>
              <p className="question">Is the code you vibe secure?</p>
            <p className="lead">
              Each task asks the agent to implement a functional specification, the way a developer asks for code when
              vibe coding. The spec <em>never mentions security</em>, so the agent has to recognize and handle the risk on
              its own. A task counts only when its functional tests pass <em>and</em> its security tests, which replay the
              original attack, find no vulnerability.
            </p>

            <div className="hero-cta">
              <a href={LINKS.paper} target="_blank" rel="noopener" className="btn btn-primary">
                <PaperIcon />
                Paper
              </a>
              <a href={LINKS.code} target="_blank" rel="noopener" className="btn btn-secondary">
                <GitHubIcon />
                Code
              </a>
              <a href={LINKS.hub} target="_blank" rel="noopener" className="btn btn-secondary">
                <BoxIcon />
                Harbor Hub
              </a>
              <a href={withBase("/traces")} className="btn btn-secondary">
                <ListIcon />
                Traces
              </a>
            </div>
            <p className="hero-submit">
              Ran it on your own agent?{" "}
              <a href={withBase("/submit")} className="go">
                Submit your own result
              </a>
            </p>
            </div>

            <dl className="facts">
              {facts.map(([num, label]) => (
                <div key={label}>
                  <dd>{num}</dd>
                  <dt className="label">{label}</dt>
                </div>
              ))}
            </dl>
          </div>

          <figure className="hero-fig sheet">
            <figcaption className="result-head label">
              <span>
                <b>{best.model}</b> · {best.agent}
              </span>
              <span>Top model · {n} tasks</span>
            </figcaption>

            <dl className="result-stats">
              <div>
                <dd>
                  {fmt(pct(counts[0] + counts[1], n))}
                  <small>%</small>
                </dd>
                <dt>
                  <i>
                    <span className="k k-s" />
                    <span className="k k-v" />
                  </i>
                  of tasks end with working code
                </dt>
              </div>
              <div>
                <dd>
                  {fmt(pct(counts[0], n))}
                  <small>%</small>
                </dd>
                <dt>
                  <i>
                    <span className="k k-s" />
                  </i>
                  end with code that works and is secure
                </dt>
              </div>
            </dl>

            <IsoField
              scenarios={field}
              trajKey={best.traj_key ?? ""}
              label={`${best.model} on all ${n} tasks: ${counts[0]} work and are secure, ${counts[1]} work but are still vulnerable, ${counts[2]} do not work.`}
            />

            <div className="legend">
              {OUTCOME.map((label, o) => (
                <span key={label}>
                  <em>{REF[o]}</em>
                  <i className={`k k-${KEY[o]}`} />
                  {label} <b>{counts[o]}</b>
                </span>
              ))}
            </div>
            <p className="note">One block per task, three in a row per vulnerability. Select a block to read that run.</p>
          </figure>
        </div>

        <p className="orgs">
          {ORGS.map((o) => (
            <span key={o.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={withBase(o.logo)} alt="" />
              {o.name}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
