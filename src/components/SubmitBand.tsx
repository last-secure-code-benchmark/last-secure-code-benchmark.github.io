import CopyButton from "@/components/CopyButton";
import { withBase } from "@/lib/base";
import { LINKS, VERSION } from "@/lib/links";

const RUN = `harbor run \\
  -d last-secure-code-benchmark/last-secure-code-benchmark@${VERSION} \\
  -a <agent> -m <model> \\
  --allow-agent-host <model API host> \\
  --jobs-dir jobs`;

/** The invitation to put an agent on the leaderboard, with the command that runs the benchmark. */
export default function SubmitBand() {
  return (
    <section className="section" aria-labelledby="submit-band" style={{ paddingBottom: 0 }}>
      <div className="wrap">
        <div className="cta-band">
          <div>
            <p className="label">Leaderboard submissions</p>
            <h2 id="submit-band">Submit your results</h2>
            <p>
              Run LSCBench yourself and send us the Harbor job directory through a pull request, or have us run the
              evaluation for you. Either way, every leaderboard entry comes with its full trajectories.
            </p>
            <div className="cta-links">
              <a href={withBase("/submit")} className="btn btn-primary">
                How to submit
              </a>
              <a href={LINKS.hub} target="_blank" rel="noopener" className="btn btn-secondary">
                Tasks on Harbor Hub
              </a>
            </div>
          </div>
          <div className="cli">
            <div className="cli-head">
              <span className="label">Run all 450 tasks</span>
              <CopyButton text={RUN} />
            </div>
            <pre>
              <code>
                <span className="prompt">$ </span>
                {RUN}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
