// Tooltips are plain text in a `data-tt` attribute, so server-rendered marks
// need no code of their own; TooltipLayer reads the attribute on hover and focus.
//
// Line 1 is the title. A line of `key|label|value` is a row with a colour key
// (see the .k-* classes), and a line starting with `~` is a note.

/** s/v/n: outcome squares. 0–3: the scenario ramp. f/j/c: line keys. m: a neutral mark. -: no key. */
export type TipKey = "s" | "v" | "n" | "0" | "1" | "2" | "3" | "f" | "j" | "c" | "m" | "-";
export type TipRow = [key: TipKey, label: string, value: string];

const clean = (s: string) => s.replace(/[|\n]/g, " ");

export function tip(title: string, rows: TipRow[] = [], note?: string): string {
  return [
    clean(title),
    ...rows.map(([k, label, value]) => `${k}|${clean(label)}|${clean(value)}`),
    ...(note ? [`~${clean(note)}`] : []),
  ].join("\n");
}

export type ParsedTip = { title: string; rows: TipRow[]; notes: string[] };

export function parseTip(raw: string): ParsedTip {
  const [title = "", ...rest] = raw.split("\n");
  const rows: TipRow[] = [];
  const notes: string[] = [];
  for (const line of rest) {
    if (line.startsWith("~")) notes.push(line.slice(1));
    else {
      const [k, label, value] = line.split("|");
      if (label !== undefined) rows.push([k as TipKey, label, value ?? ""]);
      else if (line) notes.push(line);
    }
  }
  return { title, rows, notes };
}
