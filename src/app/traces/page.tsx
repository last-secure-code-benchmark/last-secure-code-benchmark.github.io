import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import TracesBrowser from "@/components/TracesBrowser";

export const metadata: Metadata = {
  title: "Traces · Last Secure Code Benchmark",
  description: "Browse per-task agent runs: full turn-by-turn trajectories, verifier verdicts, and workspace artifacts.",
};

export default function TracesPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <div className="wrap">
          <header className="page-head">
            <p className="label">Agent runs</p>
            <h1 className="h-page">Traces</h1>
            <p className="lead">
              Every run, end to end: the agent&apos;s turns and tool calls, the verifier&apos;s functional and secure
              verdict, and the files left in the workspace. F is the functional suite and S the security suite; a run is
              solved only when both pass.
            </p>
          </header>
          <div className="page-body">
            <TracesBrowser />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
