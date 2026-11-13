"use client";

import { useSearchParams } from "next/navigation";
import { withBase } from "@/lib/base";
import TraceRun from "@/components/TraceRun";

/** Reads ?key=<model__agent>&task=<task> so one static page serves every trace. */
export default function TraceRunFromQuery() {
  const params = useSearchParams();
  const key = params.get("key") || "";
  const task = params.get("task") || "";
  if (!key || !task) {
    return (
      <p className="wrap lead" style={{ paddingBlock: "4rem" }}>
        No trace selected. Pick one from the{" "}
        <a href={withBase("/traces")} className="link">
          traces browser
        </a>
        .
      </p>
    );
  }
  return <TraceRun trajKey={key} task={task} />;
}
