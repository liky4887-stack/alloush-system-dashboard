// Procedurally drawn "slides" in the logo's visual language (navy + steel-grey angular shards).
// These are illustrations, not photographs: no oil-field photos were supplied.

export const SLIDE_COUNT = 5;
const NAVY = '#2d4256';
const DEEP = '#16222f';
const STEEL = '#8ea3b5';
const MIST = '#dfe5ea';
const AMBER = '#d99a4a';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function shards(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, n: number, cols: string[], alpha: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const cx = r() * w, cy = r() * h, size = (0.12 + r() * 0.3) * h;
    const pts = 4 + Math.floor(r() * 2);
    ctx.beginPath();
    for (let k = 0; k < pts; k++) {
      const a = (k / pts) * Math.PI * 2 + r() * 0.9;
      const rad = size * (0.55 + r() * 0.6);
      const x = cx + Math.cos(a) * rad * 1.5, y = cy + Math.sin(a) * rad;
      if (k) { ctx.lineTo(x, y); } else { ctx.moveTo(x, y); }
    }
    ctx.closePath();
    ctx.globalAlpha = alpha * (0.5 + r() * 0.8);
    ctx.fillStyle = cols[Math.floor(r() * cols.length)];
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function base(ctx: CanvasRenderingContext2D, w: number, h: number, a: string, b: string) {
  const g = ctx.createLinearGradient(0, 0, w * 0.6, h);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}

function derrick(ctx: CanvasRenderingContext2D, x: number, baseY: number, hgt: number, wid: number, color: string, lw: number) {
  const top = baseY - hgt, topW = wid * 0.12;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const xl = (y: number) => x - wid / 2 + ((baseY - y) / hgt) * (wid / 2 - topW / 2);
  const xr = (y: number) => x + wid / 2 - ((baseY - y) / hgt) * (wid / 2 - topW / 2);
  ctx.beginPath(); ctx.moveTo(x - wid / 2, baseY); ctx.lineTo(x - topW / 2, top); ctx.moveTo(x + wid / 2, baseY); ctx.lineTo(x + topW / 2, top); ctx.stroke();
  ctx.lineWidth = lw * 0.5;
  const step = hgt / 12;
  for (let i = 0; i < 12; i++) {
    const y1 = baseY - i * step, y2 = y1 - step;
    ctx.beginPath();
    ctx.moveTo(xl(y1), y1); ctx.lineTo(xr(y2), y2);
    ctx.moveTo(xr(y1), y1); ctx.lineTo(xl(y2), y2);
    ctx.moveTo(xl(y2), y2); ctx.lineTo(xr(y2), y2);
    ctx.stroke();
  }
  ctx.fillRect(x - topW * 0.9, top - hgt * 0.035, topW * 1.8, hgt * 0.035);
  ctx.fillRect(x - lw * 0.4, top - hgt * 0.09, lw * 0.8, hgt * 0.06);
  ctx.fillRect(x - wid * 0.62, baseY, wid * 1.24, lw * 1.4);
}

function gear(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, teeth: number, color: string, alpha: number) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const rad = i % 2 ? r * 0.82 : r;
    const a2 = a + (Math.PI / teeth) * 0.5;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    ctx.lineTo(cx + Math.cos(a2) * rad, cy + Math.sin(a2) * rad);
  }
  ctx.closePath(); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.38, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}

export function drawSlide(i: number, w: number, h: number, logoLight: HTMLImageElement | null): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  switch (i) {
    case 0: { // brand
      base(ctx, w, h, DEEP, NAVY);
      shards(ctx, w, h, 11, 9, [NAVY, STEEL, MIST], 0.16);
      if (logoLight) { const lh = h * 0.78, lw = lh * (logoLight.width / logoLight.height); ctx.globalAlpha = 0.9; ctx.drawImage(logoLight, w * 0.62 - lw / 2, h * 0.5 - lh / 2, lw, lh); ctx.globalAlpha = 1; }
      break;
    }
    case 1: { // drilling
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0f1b28'); g.addColorStop(0.62, '#3c556c'); g.addColorStop(0.78, '#8a8f8c'); g.addColorStop(0.781, '#1a2733'); g.addColorStop(1, '#0e1721');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const glow = ctx.createRadialGradient(w * 0.7, h * 0.78, 0, w * 0.7, h * 0.78, h * 0.55);
      glow.addColorStop(0, 'rgba(217,154,74,.42)'); glow.addColorStop(1, 'rgba(217,154,74,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      derrick(ctx, w * 0.84, h * 0.79, h * 0.34, h * 0.14, '#0b121a', 2);
      derrick(ctx, w * 0.66, h * 0.79, h * 0.74, h * 0.3, '#0b121a', 5);
      ctx.fillStyle = '#0b121a'; ctx.fillRect(0, h * 0.79, w, h * 0.21);
      break;
    }
    case 2: { // safety: gauge + hazard band
      base(ctx, w, h, NAVY, DEEP);
      shards(ctx, w, h, 23, 6, [STEEL, MIST], 0.09);
      const cx = w * 0.66, cy = h * 0.5;
      for (let k = 0; k < 4; k++) { ctx.strokeStyle = MIST; ctx.globalAlpha = 0.16 - k * 0.025; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, h * (0.18 + k * 0.1), 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 0.5; ctx.strokeStyle = MIST;
      for (let t = 0; t < 60; t++) { const a = (t / 60) * Math.PI * 2, r1 = h * 0.5, r2 = h * (t % 5 ? 0.53 : 0.57); ctx.lineWidth = t % 5 ? 1.5 : 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.strokeStyle = AMBER; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(-0.7) * h * 0.4, cy + Math.sin(-0.7) * h * 0.4); ctx.stroke();
      ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.rect(0, h * 0.9, w, h * 0.1); ctx.clip(); ctx.fillStyle = AMBER; ctx.globalAlpha = 0.8;
      for (let x = -h; x < w + h; x += 70) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 36, h); ctx.lineTo(x + 36 + h * 0.1, h * 0.9); ctx.lineTo(x + h * 0.1, h * 0.9); ctx.closePath(); ctx.fill(); }
      ctx.restore(); ctx.globalAlpha = 1;
      break;
    }
    case 3: { // crew: network of people / schedule
      base(ctx, w, h, DEEP, NAVY);
      ctx.strokeStyle = STEEL; ctx.globalAlpha = 0.1; ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      const r = rng(5), pts: [number, number][] = [];
      for (let k = 0; k < 22; k++) pts.push([w * (0.3 + r() * 0.68), h * (0.1 + r() * 0.8)]);
      ctx.globalAlpha = 0.28; ctx.strokeStyle = MIST; ctx.lineWidth = 1.5;
      pts.forEach((p, a) => pts.forEach((q, b) => { if (b > a && Math.hypot(p[0] - q[0], p[1] - q[1]) < h * 0.32) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } }));
      pts.forEach((p, k) => { ctx.globalAlpha = 0.85; ctx.fillStyle = k % 6 === 0 ? AMBER : MIST; ctx.beginPath(); ctx.arc(p[0], p[1], 6 + (k % 4) * 3, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
      break;
    }
    case 4: { // maintenance: gears
      base(ctx, w, h, NAVY, DEEP);
      shards(ctx, w, h, 41, 5, [STEEL, MIST], 0.08);
      gear(ctx, w * 0.68, h * 0.46, h * 0.38, 14, STEEL, 0.55);
      gear(ctx, w * 0.9, h * 0.8, h * 0.22, 10, MIST, 0.4);
      gear(ctx, w * 0.5, h * 0.84, h * 0.16, 9, STEEL, 0.4);
      break;
    }
    default: { // compliance: shield + check
      base(ctx, w, h, DEEP, NAVY);
      shards(ctx, w, h, 61, 7, [NAVY, STEEL, MIST], 0.12);
      const cx = w * 0.68, cy = h * 0.5, s = h * 0.62;
      ctx.beginPath(); ctx.moveTo(cx, cy - s / 2); ctx.lineTo(cx + s * 0.42, cy - s * 0.32); ctx.lineTo(cx + s * 0.4, cy + s * 0.08); ctx.quadraticCurveTo(cx + s * 0.3, cy + s * 0.38, cx, cy + s / 2); ctx.quadraticCurveTo(cx - s * 0.3, cy + s * 0.38, cx - s * 0.4, cy + s * 0.08); ctx.lineTo(cx - s * 0.42, cy - s * 0.32); ctx.closePath();
      ctx.fillStyle = MIST; ctx.globalAlpha = 0.16; ctx.fill(); ctx.globalAlpha = 0.6; ctx.strokeStyle = MIST; ctx.lineWidth = 4; ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = AMBER; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(cx - s * 0.16, cy + s * 0.02); ctx.lineTo(cx - s * 0.03, cy + s * 0.15); ctx.lineTo(cx + s * 0.2, cy - s * 0.13); ctx.stroke();
    }
  }
  return c;
}
