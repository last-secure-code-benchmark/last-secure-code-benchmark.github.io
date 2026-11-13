import SiteHeader from "@/components/SiteHeader";
import Hero from "@/components/Hero";
import Leaderboard, { type LbRow } from "@/components/Leaderboard";
import Analysis from "@/components/Analysis";
import Overview from "@/components/Overview";
import Scoring from "@/components/Scoring";
import CaseStudy from "@/components/CaseStudy";
import SubmitBand from "@/components/SubmitBand";
import Citation from "@/components/Citation";
import SiteFooter from "@/components/SiteFooter";
import KonamiEgg from "@/components/KonamiEgg";
import { N_SCENARIOS, N_TASKS, ROWS, ratesBy, score } from "@/lib/analysis";
import { modelMark } from "@/lib/models";

export default function Home() {
  const board: LbRow[] = ROWS.map((r) => ({
    model: r.model,
    agent: r.agent,
    trajKey: r.traj_key ?? "",
    mark: modelMark(r.model),
    rates: ratesBy(r),
    scenarioJoint: score(r).scenarioJoint,
  }));
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Leaderboard rows={board} nTasks={N_TASKS} nScenarios={N_SCENARIOS} />
        <Analysis />
        <Overview />
        <Scoring />
        <CaseStudy />
        <SubmitBand />
        <Citation />
      </main>
      <SiteFooter />
      <KonamiEgg />
    </>
  );
}
