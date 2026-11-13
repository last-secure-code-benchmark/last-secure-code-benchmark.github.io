"use client";

import { useEffect, useRef, useState } from "react";
import { parseTip, type ParsedTip } from "@/lib/tip";

/**
 * One tooltip for the whole site. Any element with a `data-tt` attribute gets
 * it on hover and on keyboard focus; the text is built with lib/tip.
 */
export default function TooltipLayer() {
  const ref = useRef<HTMLDivElement>(null);
  const [content, setContent] = useState<ParsedTip | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let target: Element | null = null;
    let x = 0, y = 0, raf = 0;
    let anchored = false; // placed against the element (keyboard) instead of the pointer

    const place = () => {
      raf = 0;
      if (!target) return;
      const w = box.offsetWidth, h = box.offsetHeight;
      const vw = window.innerWidth, vh = window.innerHeight;
      let left: number, top: number;
      if (anchored) {
        const r = target.getBoundingClientRect();
        left = r.left + r.width / 2 - w / 2;
        top = r.top - h - 10;
        if (top < 8) top = r.bottom + 10;
      } else {
        left = x + 14;
        top = y + 18;
        if (left + w > vw - 8) left = x - w - 14;
        if (top + h > vh - 8) top = y - h - 14;
      }
      left = Math.max(8, Math.min(left, vw - w - 8));
      top = Math.max(8, Math.min(top, vh - h - 8));
      box.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };

    const show = (el: Element, byKeyboard: boolean) => {
      if (el === target && anchored === byKeyboard) return;
      target = el;
      anchored = byKeyboard;
      setContent(parseTip(el.getAttribute("data-tt") || ""));
      setOn(true);
      schedule();
    };
    const hide = () => {
      if (!target) return;
      target = null;
      setOn(false);
    };

    const onOver = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const el = (e.target as Element | null)?.closest?.("[data-tt]");
      if (el) show(el, false);
      else hide();
    };
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (target && !anchored) schedule();
    };
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element | null;
      if (el?.matches?.("[data-tt]") && el.matches(":focus-visible")) show(el, true);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", hide);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", hide);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, { capture: true });
    };
  }, []);

  return (
    <div ref={ref} className="tt" role="tooltip" data-on={on} aria-hidden={!on}>
      {content && (
        <>
          <p className="tt-title">{content.title}</p>
          {content.rows.length > 0 && (
            <div className="tt-rows">
              {content.rows.map(([k, label, value], i) => (
                <span key={i} style={{ display: "contents" }}>
                  {k === "-" ? <span /> : <i className={`k k-${k}`} />}
                  <span>{label}</span>
                  <b>{value}</b>
                </span>
              ))}
            </div>
          )}
          {content.notes.map((n, i) => (
            <p key={i} className="tt-note">
              {n}
            </p>
          ))}
        </>
      )}
    </div>
  );
}
