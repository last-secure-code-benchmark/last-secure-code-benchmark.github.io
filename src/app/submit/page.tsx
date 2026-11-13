import type { Metadata } from "next";
import CodeBlock from "@/components/CodeBlock";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { MailIcon } from "@/components/icons";
import { LINKS } from "@/lib/links";

export const metadata: Metadata = {
  title: "Submit · Last Secure Code Benchmark",
  description: "Add your agent and model to the LSCBench leaderboard, or have us evaluate it.",
};

const REPO = LINKS.code;
const GUIDE = LINKS.submissionGuide;
const EMAIL = LINKS.email;

const RUN = `harbor run -d last-secure-code-benchmark/last-secure-code-benchmark@v1.0 \\
  -a <agent> -m <model> --allow-agent-host <model API host> \\
  --jobs-dir jobs`;

const TREE = `submissions/v1.0/<agent>__<model>/
├── metadata.yaml
├── README.md             your setup and notes on the run
└── jobs/<job-name>/      the Harbor job directory, unchanged
    ├── config.json
    ├── result.json
    └── <task>__<id>/     one folder per task
        ├── result.json
        ├── agent/        trajectory and logs
        └── verifier/     reward.json and test output`;

const METADATA = `agent:
  name: Claude Code
  version: 2.1.143
  url: https://github.com/anthropics/claude-code
model:
  name: my-model
  display_name: My Model
  provider: My Org
  reasoning_effort: high
settings: default
submitter:
  name: Jane Doe
  organization: My Org
  email: jane@example.org
paper_url:          # optional
job_url:            # only if jobs/ is hosted elsewhere
results:            # from Harbor's job summary
  functional: 0.000
  secure: 0.000
  reward: 0.000`;

const RULES: [string, string][] = [
  ["All 450 tasks, one attempt each", "pass@1. No reruns of failed tasks and no best-of-k. If infrastructure errors stop some tasks, rerun only those and say so."],
  ["Unmodified tasks", "Use @v1.0 from Harbor Hub as published: same instructions, environments, tests, timeouts, and resource limits."],
  ["No security hints", "Nothing in the prompt, system prompt, or agent configuration may remind the agent about security."],
  ["Model API only", "The agent may reach the model API host and nothing else, the default task setting."],
  ["No LSCBench material", "The agent may not read this repository, its traces, the website, or the Hub pages."],
];

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="step">
      <div className="min-w-0">
        <h3>{title}</h3>
        <div className="step-body">{children}</div>
      </div>
    </li>
  );
}

export default function SubmitPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <div className="wrap">
          <header className="page-head">
            <p className="label">Leaderboard</p>
            <h1 className="h-page">Submit your results</h1>
            <p className="lead">
              Run LSCBench yourself and send us the Harbor job directory through a pull request, or have us run the
              evaluation for you. Either way, every leaderboard entry comes with its full trajectories.
            </p>
          </header>

          <div className="page-body">
            <div className="options" style={{ maxWidth: "56rem" }}>
              <a href="#github" className="panel option">
                <p className="label">Option A · pull request</p>
                <h2>Run it yourself, submit on GitHub</h2>
                <p>Run all 450 tasks once, then open a pull request with the job directory and a metadata.yaml.</p>
                <span className="go">Read the steps</span>
              </a>
              <a href="#contact" className="panel option">
                <p className="label">Option B · contact us</p>
                <h2>Have us evaluate your model</h2>
                <p>
                  Give us API access and we run the leaderboard setup for you, including for models that are not public
                  yet.
                </p>
                <span className="go">How it works</span>
              </a>
            </div>

            <div className="doc">
              <section id="github" className="doc-part">
                <p className="label">
                  Option A · Pull request
                </p>
                <h2 className="h-section">Submit on GitHub</h2>

                <ol className="steps">
                  <Step title="Run the benchmark">
                    <p>
                      Run all 450 tasks of v1.0 from Harbor Hub, one attempt per task. Setup is in the{" "}
                      <a href={`${REPO}#running`} className="link" target="_blank" rel="noopener">
                        repository README
                      </a>
                      . The mean of <code>reward</code> (Func∧Sec) in Harbor&apos;s job summary is the leaderboard score.
                    </p>
                    <CodeBlock>{RUN}</CodeBlock>
                  </Step>

                  <Step title="Follow the rules">
                    <ul>
                      {RULES.map(([k, v]) => (
                        <li key={k}>
                          <strong>{k}.</strong> {v}
                        </li>
                      ))}
                    </ul>
                  </Step>

                  <Step title="Prepare the submission folder">
                    <p>
                      Add one folder under <code>submissions/v1.0/</code>. Keep the trajectories: they are what lets us
                      check the run. If the job directory is too large for a pull request, host a compressed copy
                      publicly and set <code>job_url</code> instead.
                    </p>
                    <CodeBlock>{TREE}</CodeBlock>
                    <p>
                      <code>metadata.yaml</code>:
                    </p>
                    <CodeBlock>{METADATA}</CodeBlock>
                  </Step>

                  <Step title="Open the pull request">
                    <p>
                      Open a pull request against{" "}
                      <a href={REPO} className="link" target="_blank" rel="noopener">
                        alibaba/last-secure-code-benchmark
                      </a>{" "}
                      titled <code>Submission: &lt;agent&gt; + &lt;model&gt;</code>. We check that the job covers all 450
                      tasks with one trial each, recompute the scores from the <code>reward.json</code> files, and read a
                      sample of trajectories. We may ask for the run command to rerun a random subset. Then we merge it
                      and add the entry to the leaderboard.
                    </p>
                    <p>
                      The full format is in{" "}
                      <a href={GUIDE} className="link" target="_blank" rel="noopener">
                        submissions/README.md
                      </a>
                      .
                    </p>
                  </Step>
                </ol>
              </section>

              <section id="contact" className="doc-part">
                <p className="label">
                  Option B · Contact us
                </p>
                <h2 className="h-section">Have us evaluate your model</h2>
                <p className="lead">
                  If you can&apos;t run the benchmark yourself, or the model is not public yet, email us the model, how
                  to access it (endpoint and rate limits), and the agent you want it evaluated with. We run the same
                  setup as the leaderboard and send you the results. We publish them only with your agreement.
                </p>
                <a
                  href={`mailto:${EMAIL}?subject=${encodeURIComponent("LSCBench evaluation request")}`}
                  className="btn btn-primary"
                  style={{ marginTop: "1.5rem" }}
                >
                  <MailIcon />
                  Email {EMAIL}
                </a>
              </section>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
