import BrandMark from "@/components/BrandMark";
import NavLinks from "@/components/NavLinks";
import ThemeToggle from "@/components/ThemeToggle";
import { GitHubIcon } from "@/components/icons";
import { withBase } from "@/lib/base";
import { LINKS } from "@/lib/links";

export default function SiteHeader() {
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <a href={withBase("/")} className="brand" aria-label="Last Secure Code Benchmark, home">
          <BrandMark size={20} />
          <span className="brand-word">LSCBench</span>
        </a>
        <NavLinks />
        <div className="topbar-actions">
          <ThemeToggle />
          <a href={LINKS.code} target="_blank" rel="noopener" className="icon-btn" aria-label="Code on GitHub">
            <GitHubIcon />
          </a>
          <a href={LINKS.paper} target="_blank" rel="noopener" className="btn btn-primary btn-sm" style={{ marginLeft: "0.4rem" }}>
            Paper
          </a>
        </div>
      </div>
    </header>
  );
}
