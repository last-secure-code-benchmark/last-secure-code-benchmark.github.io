import { CheckIcon, CrossIcon, DashIcon } from "@/components/icons";

/** A verifier verdict: passed, failed, or not recorded. Always an icon and a word, never colour alone. */
export default function Verdict({ label, value }: { label: string; value?: number | boolean | null }) {
  const state = value == null ? "na" : value === 1 || value === true ? "ok" : "bad";
  return (
    <span className={`verdict ${state === "ok" ? "verdict-ok" : state === "bad" ? "verdict-bad" : ""}`}>
      {label}
      {state === "ok" ? <CheckIcon /> : state === "bad" ? <CrossIcon /> : <DashIcon />}
      <span className="sr-only">{state === "ok" ? "passed" : state === "bad" ? "failed" : "not recorded"}</span>
    </span>
  );
}
