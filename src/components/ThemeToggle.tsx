"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/icons";

/** The theme lives on <html data-theme>; the script in the layout sets it before the first paint. */
function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}
const read = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const readOnServer = () => null;

export default function ThemeToggle() {
  const theme = useSyncExternalStore<"dark" | "light" | null>(subscribe, read, readOnServer);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="icon-btn"
      aria-label={theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme"}
    >
      {/* nothing until mounted, so the server and the browser agree */}
      {theme === null ? <span style={{ width: "1.05rem", height: "1.05rem" }} /> : theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
