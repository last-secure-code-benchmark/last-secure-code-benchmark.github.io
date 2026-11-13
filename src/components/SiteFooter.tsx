import { withBase } from "@/lib/base";
import { LINKS } from "@/lib/links";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-inner">
          <nav aria-label="Footer">
            <a href={LINKS.paper} target="_blank" rel="noopener">
              Paper
            </a>
            <a href={LINKS.code} target="_blank" rel="noopener">
              Code
            </a>
            <a href={LINKS.hub} target="_blank" rel="noopener">
              Harbor Hub
            </a>
            <a href={withBase("/traces")}>Traces</a>
            <a href={withBase("/submit")}>Submit</a>
          </nav>
          <p className="footer-meta">
            <span>© {new Date().getFullYear()} Last Secure Code Benchmark</span>
            <span className="egg-hint" title="try it">
              ↑↑↓↓←→←→BA
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
