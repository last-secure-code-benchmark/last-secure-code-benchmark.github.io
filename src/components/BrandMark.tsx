/**
 * The mark is the benchmark's scoring table in miniature: functional × secure,
 * four cells, and only the last one counts.
 */
export default function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="brand-mark" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" className="bm" />
      <rect x="13" y="1" width="10" height="10" className="bm" />
      <rect x="1" y="13" width="10" height="10" className="bm" />
      <rect x="13" y="13" width="10" height="10" className="bm bm-last" />
    </svg>
  );
}
