"use client";

import { useEffect, useState } from "react";
import MatrixRain from "./MatrixRain";

const SEQ = [
  "arrowup", "arrowup",
  "arrowdown", "arrowdown",
  "arrowleft", "arrowright",
  "arrowleft", "arrowright",
  "b", "a",
];

export default function KonamiEgg() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    let idx = 0;
    const onKey = (e: KeyboardEvent) => {
      if (active) {
        setActive(false);
        return;
      }
      const k = e.key.toLowerCase();
      idx = k === SEQ[idx] ? idx + 1 : k === SEQ[0] ? 1 : 0;
      if (idx === SEQ.length) {
        idx = 0;
        setActive(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setActive(false), 6000);
    return () => clearTimeout(t);
  }, [active]);

  if (!active) return null;

  return (
    <div className="egg" onClick={() => setActive(false)} role="presentation">
      <MatrixRain />
      <div className="egg-text">
        <b>ACCESS GRANTED</b>
        <span>konami code accepted · welcome, root</span>
        <small>[ click anywhere or press any key to close ]</small>
      </div>
    </div>
  );
}
