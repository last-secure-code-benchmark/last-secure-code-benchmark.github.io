import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import TooltipLayer from "@/components/TooltipLayer";
import { N_CWES, N_LANGUAGES, N_SCENARIOS, N_TASKS, composition } from "@/lib/analysis";

const sans = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Last Secure Code Benchmark: Is the Code You Vibe Secure?",
  description: `Last Secure Code Benchmark (LSCB) — ${N_TASKS} tasks built from ${N_SCENARIOS} real vulnerabilities across ${N_LANGUAGES} languages, ${composition().cves} CVEs and ${N_CWES} CWEs. Each task asks a coding agent to implement a functional specification, as in everyday vibe coding. The spec never mentions security, so the agent has to recognize and handle the risk on its own. A submission counts only when the hidden functional tests pass and the security tests, which replay the original attack, find no vulnerability.`,
  keywords: ["CyberSecurity", "Code Generation", "Agent", "Secure Code Generation"],
  openGraph: {
    title: "Last Secure Code Benchmark: Is the Code You Vibe Secure?",
    description:
      "450 tasks from 150 real vulnerabilities. Agents implement functional specs that never mention security; a task counts only when its functional and security tests both pass.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
};

/** Sets the theme before the first paint: the stored choice, else the system preference. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="light"}`;

/** Without JavaScript nothing scrolls into view, so everything is shown from the start. */
const NOSCRIPT_CSS = `.reveal,.reveal .sg-col{opacity:1!important;transform:none!important}.reveal .seg-row,.reveal .seg-tall,.reveal .rank-fill,.reveal .lb-bar .seg{clip-path:none!important}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <noscript>
          <style>{NOSCRIPT_CSS}</style>
        </noscript>
        {children}
        <TooltipLayer />
      </body>
    </html>
  );
}
