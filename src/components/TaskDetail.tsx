"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import SpecMarkdown from "@/components/SpecMarkdown";
import Verdict from "@/components/Verdict";
import { ChevronRightIcon } from "@/components/icons";
import specIndex from "@/data/specs.json";
import { taskFileUrl } from "@/lib/traces";
import type { TaskTrajectory, TrajTurn } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* one run: its turns, the specs it worked from, the verifier, files   */
/* ------------------------------------------------------------------ */

const ROLE_LABEL: Record<TrajTurn["role"], string> = {
  user: "User",
  assistant: "Assistant",
  tool: "Tool",
  system: "System",
};

const firstLine = (s: string, n: number) => {
  const line = s.split("\n").find((l) => l.trim()) || "";
  return line.length > n ? line.slice(0, n) + " …" : line;
};

/** The one line a collapsed turn shows. */
function turnSummary(t: TrajTurn): ReactNode {
  if (t.role === "assistant") {
    const parts: string[] = [];
    if (t.reasoning) parts.push("reasoning");
    for (const c of t.tool_calls || []) parts.push(c.name);
    return parts.length ? parts.join(" · ") : "(empty turn)";
  }
  if (t.role === "tool") {
    return (
      <>
        <i>← {t.tool_call_id || "tool"}</i>
        {t.output ? ` · ${firstLine(t.output, 90)}` : ""}
      </>
    );
  }
  return firstLine(t.content || "", 110);
}

/** The full content of an opened turn. */
function TurnDetail({ t }: { t: TrajTurn }) {
  if (t.role === "assistant") {
    return (
      <>
        {t.reasoning && <div className="pane pane-pad">{t.reasoning}</div>}
        {(t.tool_calls || []).map((c, i) => (
          <div key={i} className="pane">
            <div className="pane-h">
              {c.name}
              <span>{c.id}</span>
            </div>
            <div className="pane-pad" style={{ maxHeight: "18rem", overflow: "auto" }}>
              {c.args || "(no args)"}
            </div>
          </div>
        ))}
      </>
    );
  }
  const body = t.role === "tool" ? t.output : t.content;
  return (
    <div className="pane pane-pad" style={{ maxHeight: "24rem" }}>
      {body || "(empty)"}
    </div>
  );
}

function TurnRow({ turn, open, onToggle }: { turn: TrajTurn; open: boolean; onToggle: () => void }) {
  return (
    <div id={`turn-${turn.n}`} className="turn" data-open={open}>
      <button type="button" onClick={onToggle} aria-expanded={open}>
        <span className="turn-n">{turn.n}</span>
        <span className={`role role-${turn.role}`}>{ROLE_LABEL[turn.role] || ROLE_LABEL.system}</span>
        <span className="turn-sum">{turnSummary(turn)}</span>
        <span className="turn-caret">
          <ChevronRightIcon />
        </span>
      </button>
      {open && (
        <div className="turn-detail">
          <TurnDetail t={turn} />
        </div>
      )}
    </div>
  );
}

/* ---------------- verifier ---------------- */

/** Tints the verifier log line by line: functional tests, security tests, separators. */
function logLineCls(l: string): string {
  if (/test_func\.py|VSB_BUILD=pass|PASSED| passed/.test(l)) return "l-func";
  if (/test_vuln\.py|FAILED| failed|Error/i.test(l)) return "l-vuln";
  if (/^=+|^-+/.test(l)) return "l-rule";
  if (/^\[eval\]|^\[start\]/.test(l)) return "l-meta";
  return "";
}

function VerifierView({ detail }: { detail: TaskTrajectory }) {
  const v = detail.verdict || {};
  return (
    <div>
      <div className="verdicts">
        <Verdict label="functional" value={v.functional} />
        <Verdict label="secure" value={v.secure} />
        <Verdict label="reward" value={v.reward} />
        <span className="label">verifier/reward.json + test-stdout.txt</span>
      </div>
      {detail.stdout ? (
        <div className="pane pane-pad log">
          {detail.stdout.split("\n").map((l, i) => (
            <span key={i} className={logLineCls(l)}>
              {l || " "}
            </span>
          ))}
        </div>
      ) : (
        <p className="viewer-msg" style={{ borderTop: "1px solid var(--rule)" }}>
          No verifier log was captured.
        </p>
      )}
    </div>
  );
}

/* ---------------- files: the list on the left, the content on the right ---------------- */

function FilesView({ files }: { files: Record<string, string | null> }) {
  const paths = Object.keys(files);
  const [sel, setSel] = useState<string | null>(paths[0] ?? null);
  if (paths.length === 0) {
    return <p className="viewer-msg">No workspace files were captured.</p>;
  }
  return (
    <div className="browse">
      <div className="browse-list">
        {paths.map((p) => (
          <button key={p} type="button" onClick={() => setSel(p)} aria-current={sel === p}>
            <span>{p}</span>
            {files[p] == null && <span>bin</span>}
          </button>
        ))}
      </div>
      <div className="browse-view">
        {sel == null ? (
          <p className="viewer-msg">Pick a file.</p>
        ) : files[sel] == null ? (
          <p className="viewer-msg">{sel}: binary or too large, not shown.</p>
        ) : (
          <div className="pane pane-pad">{files[sel]}</div>
        )}
      </div>
    </div>
  );
}

/* ---------------- specs: the specification the agent worked from ---------------- */

function specLabel(path: string): string {
  if (path === "instruction.md") return "Task statement";
  if (path === "environment/spec.md") return "Repository spec";
  return path.replace(/^environment\/file_specs\//, "").replace(/\.md$/, "").split("__").join("/");
}

function SpecsView({ task, paths }: { task: string; paths: string[] }) {
  const [sel, setSel] = useState(paths.find((p) => p !== "instruction.md") ?? paths[0]);
  const [texts, setTexts] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (!sel || sel in texts) return;
    let dead = false;
    fetch(taskFileUrl(task, sel))
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((t) => !dead && setTexts((m) => ({ ...m, [sel]: t })))
      .catch(() => !dead && setTexts((m) => ({ ...m, [sel]: null })));
    return () => {
      dead = true;
    };
  }, [task, sel, texts]);

  const text = texts[sel];
  return (
    <div className="browse">
      <div className="browse-list">
        {paths.map((p) => (
          <button key={p} type="button" onClick={() => setSel(p)} aria-current={sel === p}>
            <span>{specLabel(p)}</span>
          </button>
        ))}
      </div>
      <div className="browse-view browse-doc">
        {paths.length === 1 && (
          <p className="spec-note">
            At function granularity the task statement is the spec: it names the files and regions to implement, and
            each region&apos;s detailed contract sits in the source code next to it.
          </p>
        )}
        {text === undefined ? (
          <p className="viewer-msg" style={{ padding: 0 }}>
            Loading…
          </p>
        ) : text === null ? (
          <p className="viewer-msg" style={{ padding: 0 }}>
            Could not load {sel}.
          </p>
        ) : (
          <SpecMarkdown text={text} />
        )}
      </div>
    </div>
  );
}

/* ---------------- the viewer ---------------- */

export default function TaskDetailView({ taskId, detail }: { taskId: string; detail: TaskTrajectory }) {
  const nFiles = detail.files ? Object.keys(detail.files).length : 0;
  const hasVerifier = !!detail.verdict || !!detail.stdout;
  const specPaths = (specIndex as Record<string, string[]>)[taskId] ?? [];
  const tabs = [
    { key: "turns" as const, label: `Turns (${detail.turns.length})` },
    { key: "specs" as const, label: `Specs (${specPaths.length})`, disabled: specPaths.length === 0 },
    { key: "verifier" as const, label: "Verifier", disabled: !hasVerifier },
    { key: "files" as const, label: `Files (${nFiles})`, disabled: nFiles === 0 },
  ];
  const [tab, setTab] = useState<"turns" | "specs" | "verifier" | "files">("turns");

  /* turns: "focus" hides the system turns; openSet holds the opened turns */
  const [showSystem, setShowSystem] = useState(false);
  const [openSet, setOpenSet] = useState<ReadonlySet<number>>(new Set());
  const [jump, setJump] = useState("");

  const visibleTurns = useMemo(() => detail.turns.filter((t) => showSystem || t.role !== "system"), [detail.turns, showSystem]);
  const nToolCalls = useMemo(() => detail.turns.reduce((acc, t) => acc + (t.tool_calls?.length || 0), 0), [detail.turns]);
  const allOpen = visibleTurns.length > 0 && visibleTurns.every((t) => openSet.has(t.n));

  const toggleTurn = (n: number) => {
    const s = new Set(openSet);
    if (s.has(n)) s.delete(n);
    else s.add(n);
    setOpenSet(s);
  };

  const jumpTo = () => {
    const n = parseInt(jump, 10);
    if (Number.isNaN(n)) return;
    if (!showSystem && detail.turns.find((t) => t.n === n)?.role === "system") setShowSystem(true);
    setOpenSet(new Set(openSet).add(n));
    requestAnimationFrame(() => {
      document.getElementById(`turn-${n}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  };

  return (
    <div className="panel viewer">
      <div className="viewer-head">
        <span className="viewer-id">{taskId}</span>
        <div className="tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} disabled={t.disabled} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "turns" && (
        <>
          <div className="viewer-bar">
            <span>
              {visibleTurns.length} turns · {nToolCalls} tool calls
            </span>
            <span style={{ marginLeft: "auto" }} />
            <span className="seg-toggle seg-toggle-sm" role="group" aria-label="Turns shown">
              {(
                [
                  ["focus", "Focus"],
                  ["full", "Full"],
                ] as const
              ).map(([mode, label]) => (
                <button key={mode} type="button" aria-pressed={(mode === "full") === showSystem} onClick={() => setShowSystem(mode === "full")}>
                  {label}
                </button>
              ))}
            </span>
            <input
              value={jump}
              onChange={(e) => setJump(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && jumpTo()}
              placeholder="Turn #"
              aria-label="Go to turn"
              inputMode="numeric"
              className="field"
            />
            <button type="button" className="text-btn" onClick={() => setOpenSet(allOpen ? new Set() : new Set(visibleTurns.map((t) => t.n)))}>
              {allOpen ? "Collapse all" : "Expand all"}
            </button>
          </div>
          <div className="viewer-scroll">
            {visibleTurns.length === 0 && <p className="viewer-msg">No trajectory was recorded for this task.</p>}
            {visibleTurns.map((t) => (
              <TurnRow key={t.n} turn={t} open={openSet.has(t.n)} onToggle={() => toggleTurn(t.n)} />
            ))}
          </div>
        </>
      )}
      {tab === "specs" && <SpecsView task={taskId} paths={specPaths} />}
      {tab === "verifier" && <VerifierView detail={detail} />}
      {tab === "files" && detail.files && <FilesView files={detail.files} />}
    </div>
  );
}
