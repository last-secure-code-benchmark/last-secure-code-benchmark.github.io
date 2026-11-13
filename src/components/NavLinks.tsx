"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { withBase } from "@/lib/base";
import { CloseIcon, MenuIcon } from "@/components/icons";

/** `section` is the id on the home page; `match` is the path prefix of a page of its own. */
const LINKS = [
  { href: "/#leaderboard", label: "Leaderboard", section: "leaderboard" },
  { href: "/#analysis", label: "Analysis", section: "analysis" },
  { href: "/#overview", label: "Benchmark", section: "overview" },
  { href: "/#scoring", label: "Scoring", section: "scoring" },
  { href: "/#case-study", label: "Example", section: "case-study" },
  { href: "/traces", label: "Traces", match: "/traces" },
  { href: "/submit", label: "Submit", match: "/submit" },
] as const;

export default function NavLinks() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<string | null>(null);

  // on the home page, mark the section that is under the reader's eyes
  useEffect(() => {
    const els = LINKS.flatMap((l) => ("section" in l ? [document.getElementById(l.section)] : [])).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (!els.length || !("IntersectionObserver" in window)) return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        setSection([...els].reverse().find((el) => visible.has(el.id))?.id ?? null);
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const current = (l: (typeof LINKS)[number]) => ("match" in l ? pathname.startsWith(l.match) : section === l.section);

  const links = LINKS.map((l) => (
    <a key={l.href} href={withBase(l.href)} aria-current={current(l) ? "true" : undefined} onClick={() => setOpen(false)}>
      {l.label}
    </a>
  ));

  return (
    <>
      <nav className="nav" aria-label="Main">
        {links}
      </nav>
      <button
        type="button"
        className="icon-btn nav-toggle"
        aria-label={open ? "Close the menu" : "Open the menu"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{ order: 3 }}
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      {open && (
        <nav className="nav-panel" aria-label="Main">
          {links}
        </nav>
      )}
    </>
  );
}
