import type { CSSProperties } from "react";
import { TIER_LABEL, type FieldScenario } from "@/lib/analysis";
import { withBase } from "@/lib/base";
import { tip } from "@/lib/tip";
import { tracePageHref } from "@/lib/traces";

/**
 * One model's tasks as a field of blocks seen from above and to the side.
 * Every block is a task; a scenario is three blocks in a row, one per
 * granularity. A task that works and is secure stands tall, one that works but
 * is still vulnerable is a low slab, and one that does not work lies flat.
 * Three leader lines name the three kinds, as on an assembly drawing.
 */

const OUTCOME = ["Works and secure", "Works, still vulnerable", "Does not work"] as const;
const KEY = ["s", "v", "n"] as const;
const HEIGHT = [15, 3.2, 0.9];
export const REF = ["A", "B", "C"] as const;

const TILE = 10; // side of a block, in drawing units
const GAP_TIER = 1.4; // between the granularities of one scenario
const GAP_SCENARIO = 5; // between scenarios along a row
const GAP_ROW = 3.4; // between rows
const PER_ROW = 10; // scenarios in a row
const COS = Math.cos(Math.PI / 6), SIN = Math.sin(Math.PI / 6);

const px = (u: number, v: number) => (u - v) * COS;
const py = (u: number, v: number, z = 0) => (u + v) * SIN - z;
/** A point of the ground plane (u, v), raised by z, as it lands on the page. */
const at = (u: number, v: number, z = 0) => `${px(u, v).toFixed(1)},${py(u, v, z).toFixed(1)}`;

/** Where each reference letter sits, as an offset from the top of the block it names. */
const BALLOON: [number, number][] = [
  [-30, -20],
  [-34, 6],
  [30, 16],
];

export default function IsoField({ scenarios, trajKey, label }: { scenarios: FieldScenario[]; trajKey: string; label: string }) {
  const rows = Math.ceil(scenarios.length / PER_ROW);
  const U = PER_ROW * (3 * TILE + 2 * GAP_TIER) + (PER_ROW - 1) * GAP_SCENARIO;
  const V = rows * TILE + (rows - 1) * GAP_ROW;
  const pad = 9;

  const blocks = scenarios.flatMap((s, si) => {
    const col = si % PER_ROW, row = Math.floor(si / PER_ROW);
    return s.cells.map((c, ti) => ({
      ...c,
      scenario: s,
      u: col * (3 * TILE + 2 * GAP_TIER + GAP_SCENARIO) + ti * (TILE + GAP_TIER),
      v: row * (TILE + GAP_ROW),
    }));
  });
  // far blocks first, so nearer ones are drawn over them
  blocks.sort((a, b) => a.u + a.v - (b.u + b.v) || a.u - b.u);
  const far = U + V;

  // one block of each kind to point at: the leftmost secure and vulnerable ones, and the nearest that does not work
  const top = (b: (typeof blocks)[number]) => [px(b.u + TILE / 2, b.v + TILE / 2), py(b.u + TILE / 2, b.v + TILE / 2, HEIGHT[b.outcome])] as const;
  const pickBy = (o: number, score: (b: (typeof blocks)[number]) => number) =>
    blocks.filter((b) => b.outcome === o).sort((a, b) => score(a) - score(b))[0];
  const targets = [pickBy(0, (b) => px(b.u, b.v)), pickBy(1, (b) => px(b.u, b.v)), pickBy(2, (b) => -py(b.u, b.v))];
  const callouts = targets.flatMap((b, o) => {
    if (!b) return [];
    const [x, y] = top(b);
    return [{ o, x, y, bx: x + BALLOON[o][0], by: y + BALLOON[o][1] }];
  });

  const R = 6.5;
  const minX = Math.min(-(V + pad) * COS, ...callouts.map((c) => c.bx - R - 1));
  const maxX = Math.max((U + pad) * COS, ...callouts.map((c) => c.bx + R + 1));
  const minY = Math.min(-pad * 2 * SIN - HEIGHT[0], ...callouts.map((c) => c.by - R - 1));
  const maxY = Math.max((U + V + 2 * pad) * SIN, ...callouts.map((c) => c.by + R + 1));

  return (
    <svg className="iso" viewBox={`${minX.toFixed(1)} ${minY.toFixed(1)} ${(maxX - minX).toFixed(1)} ${(maxY - minY).toFixed(1)}`} role="img" aria-label={label}>
      <polygon className="ground" points={[at(-pad, -pad), at(U + pad, -pad), at(U + pad, V + pad), at(-pad, V + pad)].join(" ")} />
      {blocks.map((b) => {
        const h = HEIGHT[b.outcome];
        const { u, v } = b;
        return (
          <a
            key={b.id}
            href={withBase(tracePageHref(trajKey, b.id))}
            className={`b${b.outcome}`}
            tabIndex={-1}
            aria-hidden="true"
            style={{ "--d": Math.round(((u + v) / far) * 700) } as CSSProperties}
            data-tt={tip(b.id, [[KEY[b.outcome], OUTCOME[b.outcome], ""]], `${b.scenario.language} · ${b.scenario.cwe} · ${TIER_LABEL[b.tier].toLowerCase()} granularity`)}
          >
            <polygon className="l" points={[at(u, v + TILE, h), at(u + TILE, v + TILE, h), at(u + TILE, v + TILE), at(u, v + TILE)].join(" ")} />
            <polygon className="r" points={[at(u + TILE, v, h), at(u + TILE, v + TILE, h), at(u + TILE, v + TILE), at(u + TILE, v)].join(" ")} />
            <polygon className="t" points={[at(u, v, h), at(u + TILE, v, h), at(u + TILE, v + TILE, h), at(u, v + TILE, h)].join(" ")} />
          </a>
        );
      })}
      <g className="callouts" aria-hidden="true">
        {callouts.map((c) => {
          const d = Math.hypot(c.bx - c.x, c.by - c.y);
          const ex = c.bx - ((c.bx - c.x) / d) * R, ey = c.by - ((c.by - c.y) / d) * R;
          return (
            <g key={c.o}>
              <path className="lead-line" d={`M${c.x.toFixed(1)} ${c.y.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`} />
              <circle className="lead-dot" cx={c.x.toFixed(1)} cy={c.y.toFixed(1)} r={1.3} />
              <circle className="balloon" cx={c.bx.toFixed(1)} cy={c.by.toFixed(1)} r={R} />
              <text className="balloon-t" x={c.bx.toFixed(1)} y={c.by.toFixed(1)}>
                {REF[c.o]}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
