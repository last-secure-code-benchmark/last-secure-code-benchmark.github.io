"use client";

import { useState, type ReactNode } from "react";
import Reveal from "@/components/Reveal";

/**
 * The body of a figure: its legend, then the chart or the same numbers as a
 * table. Both are rendered; the switch only chooses which one is shown.
 */
export default function FigureViews({ legend, chart, table }: { legend?: ReactNode; chart: ReactNode; table: ReactNode }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  return (
    <>
      <div className="fig-bar">
        <div className="legend">{view === "chart" ? legend : null}</div>
        <div className="seg-toggle seg-toggle-sm" role="group" aria-label="Show as">
          <button type="button" aria-pressed={view === "chart"} onClick={() => setView("chart")}>
            Chart
          </button>
          <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>
            Table
          </button>
        </div>
      </div>
      <Reveal className="fig-body">
        <div hidden={view !== "chart"}>{chart}</div>
        <div hidden={view !== "table"} className="data-wrap">
          {table}
        </div>
      </Reveal>
    </>
  );
}
