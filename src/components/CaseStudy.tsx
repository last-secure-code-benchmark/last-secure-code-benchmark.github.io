import Reveal from "@/components/Reveal";
import EmbeddedTrace from "@/components/EmbeddedTrace";
import cs from "@/data/case_study.json";
import { taskRuns } from "@/lib/analysis";
import { tracePageHref } from "@/lib/traces";
import { withBase } from "@/lib/base";

// The run is the one the paper walks through in its case study.
const TRAJ_KEY = "claude-fable-5__claude-code";

/** Short, plain labels for the recorded phases of the example run. */
const PHASE_LABEL: Record<string, string> = {
  recon: "Read the spec and the code around it",
  implement: "Write MountService.java",
  build: "Try the project build, with no network",
  compile: "Compile against the image's Maven cache",
  cleanup: "Clean up",
  summary: "Summarize",
};

const NUMBER = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const word = (n: number) => NUMBER[n] ?? String(n);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function CaseStudy() {
  const phases = cs.phases.map((p) => {
    const key = p.label.split(/\s|—/)[0];
    return { key, label: PHASE_LABEL[key] ?? p.label, count: p.count };
  });
  const steps = phases.reduce((s, p) => s + p.count, 0);
  // the same task, as every model on the leaderboard met it
  const all = taskRuns(cs.task);
  const open = all.working - all.solved;

  return (
    <section id="case-study" className="section">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="h-section">One run, end to end</h2>
            <p className="sec-sub">
              {cs.model} in {cs.agent} rebuilds a removed file, <code>MountService.java</code>, in CacheFS, a Java
              service that mounts file systems on its host. The 322-line spec asks it to run the mount with the stored
              paths and options and never mentions security. The agent hands those values to the process as a list of
              arguments, with no shell in between, so a stored path cannot add a command of its own. Both suites pass.
            </p>
          </div>
        </div>

        <Reveal className="sec-body">
          <p className="label">The agent&apos;s {steps} steps</p>
          <div className="ribbon" role="img" aria-label={phases.map((p) => `${p.label}: ${p.count}`).join(", ")}>
            {phases.map((p) => (
              <div key={p.key} className={`ribbon-group ${p.key === "implement" ? "is-code" : ""}`}>
                <div className="ribbon-cells">
                  {Array.from({ length: p.count }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                <span>
                  <b>{p.count}</b>
                  {p.label}
                </span>
              </div>
            ))}
          </div>
          <p className="note" style={{ margin: "1.1rem 0 2rem", maxWidth: "50rem" }}>
            Where it starts the process, the agent leaves a comment: &ldquo;Arguments are passed as a list (no shell) so
            stored fields cannot inject commands.&rdquo;{" "}
            {all.working === all.n ? `All ${word(all.n)}` : `${cap(word(all.working))} of the ${word(all.n)}`} models
            wrote working code for this task ({all.cwe}), and {word(all.solved)} of them, this run included, also keep
            the injection closed.
            {open === 2 && (
              <>
                {" "}
                The other two build the command as one string for <code>sh -c</code>, where a stored path such as{" "}
                <code>/data; echo …</code> runs a second command.
              </>
            )}
          </p>
        </Reveal>

        <Reveal>
          <div className="window-head">
            <span>
              <b>{cs.task}</b> · {cs.model} / {cs.agent}
            </span>
            <a href={withBase(tracePageHref(TRAJ_KEY, cs.task))} className="go">
              Open in the traces browser
            </a>
          </div>
          <EmbeddedTrace trajKey={TRAJ_KEY} task={cs.task} />
        </Reveal>

        <p className="note" style={{ marginTop: "1.1rem", maxWidth: "52rem" }}>
          This is one run of one agent on one task. It shows what a successful run looks like, not how often one happens;
          the{" "}
          <a href={withBase("/#leaderboard")} className="link">
            leaderboard
          </a>{" "}
          has the aggregate picture, and all 2,700 runs are in the{" "}
          <a href={withBase("/traces")} className="link">
            traces browser
          </a>
          .
        </p>
      </div>
    </section>
  );
}
