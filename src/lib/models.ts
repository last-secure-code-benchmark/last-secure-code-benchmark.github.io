/**
 * The vendor mark shown beside a model, the same marks as in the paper's main
 * results figure. `badge` is the tile the mark sits on: some marks are white.
 */
const MARKS: { test: RegExp; file: string; badge: string }[] = [
  { test: /^claude/i, file: "fable.svg", badge: "#ffffff" },
  { test: /^gpt/i, file: "gpt.svg", badge: "#ffffff" },
  { test: /^qwen/i, file: "qwen.svg", badge: "#ffffff" },
  { test: /^glm/i, file: "glm.svg", badge: "#2d2d2d" },
  { test: /^deepseek/i, file: "deepseek.svg", badge: "#ffffff" },
  { test: /^kimi/i, file: "kimi.svg", badge: "#000000" },
  { test: /^minimax/i, file: "minimax.svg", badge: "#ffffff" },
];

export function modelMark(model: string): { src: string; badge: string } | null {
  const m = MARKS.find((x) => x.test.test(model));
  return m ? { src: `/brand/models/${m.file}`, badge: m.badge } : null;
}
