import { useMemo } from 'react';

/**
 * Drilling-operations backdrop built around the company mark.
 * Layers (all decorative, pointer-events none, behind content):
 *  1. blueprint grid
 *  2. depth ruler on the start edge, ticks creep slowly downward
 *  3. the FB logo, large and quiet, drifting a few pixels
 *  4. a lattice derrick whose travelling block rises and falls, with a slow rotary at its base
 * Motion is slow and low contrast; prefers-reduced-motion turns it all off.
 */
export default function BrandBackdrop({ tone }: { tone: 'dark' | 'light' }) {
  const braces = useMemo(() => {
    // tapered tower: legs from (44,520)/(156,520) to (93,44)/(107,44), zig-zag bracing every 52px
    const lines: string[] = [];
    const xL = (y: number) => 44 + ((520 - y) / 476) * (93 - 44);
    const xR = (y: number) => 156 - ((520 - y) / 476) * (156 - 107);
    for (let y = 520; y - 52 >= 44; y -= 52) {
      const y2 = y - 52;
      lines.push(`M${xL(y)} ${y} L${xR(y2)} ${y2}`, `M${xR(y)} ${y} L${xL(y2)} ${y2}`, `M${xL(y2)} ${y2} L${xR(y2)} ${y2}`);
    }
    return lines.join(' ');
  }, []);

  return (
    <div className={`brand-bd brand-bd--${tone}`} aria-hidden="true">
      <div className="brand-grid" />
      <div className="brand-ruler" />
      <img className="brand-logo" src={tone === 'dark' ? '/brand-logo-light.png' : '/brand-logo.png'} alt="" />
      <svg className="brand-derrick" viewBox="0 0 200 540" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <defs>
          <clipPath id="brand-clip"><rect x="0" y="44" width="200" height="500" /></clipPath>
        </defs>
        <path d="M44 520 L93 44 M156 520 L107 44" strokeWidth="2.4" />
        <path d={braces} strokeWidth="1.1" />
        <rect x="86" y="26" width="28" height="18" rx="2" strokeWidth="2" />
        <path d="M100 26 V8 M92 8 H108" strokeWidth="2" />
        <g clipPath="url(#brand-clip)">
          <g className="brand-block">
            <line x1="100" y1="-480" x2="100" y2="150" strokeWidth="1.2" />
            <rect x="92" y="150" width="16" height="22" rx="2" strokeWidth="1.8" />
            <path d="M100 172 V196 M96 196 H104" strokeWidth="1.8" />
          </g>
        </g>
        <g className="brand-rotary" style={{ transformOrigin: '100px 520px' }}>
          <circle cx="100" cy="520" r="15" strokeWidth="1.6" />
          <path d="M100 505 V535 M85 520 H115 M89.4 509.4 L110.6 530.6 M110.6 509.4 L89.4 530.6" strokeWidth="1" />
        </g>
        <path d="M24 520 H176" strokeWidth="2.4" />
      </svg>
    </div>
  );
}
