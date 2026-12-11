import brandLight from '@/assets/brand-logo-light.png';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLang } from '@/i18n';
import { COMPACT_RENDERING, useMediaMatch } from './useMediaMatch';
// Loaded on demand: the particles engine is ~100 KB and is not needed to show the first screen.
const SkySparkles = lazy(() => import('./SkySparkles'));
import { drawSlide, SLIDE_COUNT } from './luminaSlides';

/**
 * Background adapted from the "lumina interactive list" reference:
 * a full-screen WebGL canvas that moves between slides with the glass-circle reveal
 * (refraction, chromatic edge, liquid wobble). Ported to plain WebGL (no three.js / gsap /
 * CDN scripts). Slides are bundled licensed photos (public/slides) with the company logo composited in; procedural fallback if a photo fails. Company's visual language.
 * Behaviour: auto-advances every 6.5 s, pauses when the tab is hidden, and under
 * prefers-reduced-motion it shows a still slide with instant changes (no auto-play).
 */

const SLIDES = [
  { ar: ['فياض برقن للخدمات النفطية', 'شريك موثوق في عمليات الحقول النفطية'], en: ['Faiad Bergin Oil Services', 'A trusted partner in oilfield operations'] },
  { ar: ['عمليات الحفر', 'فرق ميدانية تعمل على مدار الساعة'], en: ['Drilling Operations', 'Field crews working around the clock'] },
  { ar: ['الصيانة والدعم الفني', 'معدات جاهزة وفرق دعم في الميدان'], en: ['Maintenance & Support', 'Equipment ready, support teams in the field'] },
  { ar: ['إدارة الطواقم', 'جدولة تغيير الطاقم والإجازات بدقة'], en: ['Crew Management', 'Crew changes and leave scheduled with precision'] },
  { ar: ['السلامة أولاً', 'كل وردية وكل حفارة تبدأ بالسلامة'], en: ['Safety First', 'Every shift and every rig starts with safety'] },
];
const PHOTOS = ['/slides/p0.jpg', '/slides/p1.jpg', '/slides/p4.jpg', '/slides/p3.jpg', '/slides/p2.jpg'];
const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
const photoCanvas = (im: HTMLImageElement, w: number, h: number) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!; const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  x.drawImage(im, (w - im.naturalWidth * k) / 2, (h - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k); return c;
};

const VERT = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';
const FRAG = `precision highp float;
uniform sampler2D t1, t2; uniform float prog; uniform vec2 res, s1, s2; varying vec2 vUv;
vec2 cover(vec2 uv, vec2 ts){ vec2 s = res / ts; float sc = max(s.x, s.y); vec2 ss = ts * sc; vec2 off = (res - ss) * 0.5; return (uv * res - off) / ss; }
void main(){
  vec2 uv1 = cover(vUv, s1), uv2 = cover(vUv, s2);
  float time = prog * 5.0;
  float maxR = length(res) * 0.85, br = prog * maxR;
  vec2 p = vUv * res, c = res * 0.5; float d = length(p - c); float nd = d / max(br, 0.001);
  float param = smoothstep(br + 3.0, br - 3.0, d);
  vec4 img;
  if (param > 0.0) {
    float ro = 0.08 * pow(smoothstep(0.3, 1.0, nd), 1.5);
    vec2 dir = d > 0.0 ? (p - c) / d : vec2(0.0);
    vec2 du = uv2 - dir * ro;
    du += vec2(sin(time + nd * 10.0), cos(time * 0.8 + nd * 8.0)) * 0.015 * nd * param;
    float ca = 0.02 * pow(smoothstep(0.3, 1.0, nd), 1.2);
    img = vec4(texture2D(t2, du + dir * ca * 1.2).r, texture2D(t2, du + dir * ca * 0.2).g, texture2D(t2, du - dir * ca * 0.8).b, 1.0);
    float rim = smoothstep(0.95, 1.0, nd) * (1.0 - smoothstep(1.0, 1.01, nd));
    img.rgb += rim * 0.08;
  } else { img = texture2D(t2, uv2); }
  vec4 old = texture2D(t1, uv1);
  if (prog > 0.95) img = mix(img, texture2D(t2, uv2), (prog - 0.95) / 0.05);
  gl_FragColor = mix(old, img, param);
}`;

export default function LuminaBackdrop({ tone, prominent = false, ownPhoto = false, plain = false }: { tone: 'dark' | 'light'; prominent?: boolean; ownPhoto?: boolean; plain?: boolean }) {
  const { lang } = useLang();
  const compact = useMediaMatch(COMPACT_RENDERING);
  const stillPhoto = ownPhoto && compact;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const count = ownPhoto ? 1 : SLIDE_COUNT;
  const goRef = useRef<(i: number) => void>(() => {});
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(0); // text currently displayed (swaps mid-transition)
  const [textIn, setTextIn] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let alive = true, current = 0, busy = false, raf = 0, timer: number | undefined;

    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const uProg = U('prog'), uRes = U('res'), uS1 = U('s1'), uS2 = U('s2');
    gl.uniform1i(U('t1'), 0); gl.uniform1i(U('t2'), 1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const W = 1600, H = 900;
    const textures: WebGLTexture[] = [];
    const upload = (cv: HTMLCanvasElement) => {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    };
    const bind = (a: number, b: number, p: number) => {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textures[a]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textures[b]);
      gl.uniform1f(uProg, p); gl.uniform2f(uS1, W, H); gl.uniform2f(uS2, W, H);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(window.innerWidth * dpr); canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (textures.length) bind(current, current, 0);
    };

    const swapText = (to: number) => {
      setTextIn(false);
      window.setTimeout(() => { if (!alive) return; setShown(to); setTextIn(true); }, reduce ? 0 : 450);
      setIdx(to);
    };
    const go = (to: number) => {
      if (busy || to === current || !textures.length) return;
      window.clearTimeout(timer);
      swapText(to);
      if (reduce) { current = to; bind(current, current, 0); schedule(); return; }
      busy = true; const from = current, t0 = performance.now(), dur = 2300;
      const step = (now: number) => {
        if (!alive) return;
        const k = Math.min((now - t0) / dur, 1);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // power2.inOut
        bind(from, to, e);
        if (k < 1) raf = requestAnimationFrame(step); else { current = to; busy = false; bind(current, current, 0); schedule(); }
      };
      raf = requestAnimationFrame(step);
    };
    goRef.current = go;
    const schedule = () => { window.clearTimeout(timer); if (reduce || document.hidden) return; timer = window.setTimeout(() => go((current + 1) % count), 6500); };

    const logo = new Image(); logo.src = brandLight;
    const start = async () => {
      const imgs = await Promise.all((ownPhoto ? [plain ? '/slides/own-plain.jpg' : '/slides/own.jpg'] : PHOTOS).map(loadImg));
      if (!alive) return;
      for (let i = 0; i < count; i++) textures.push(upload(imgs[i] ? photoCanvas(imgs[i]!, W, H) : drawSlide(i, W, H, logo.complete && logo.naturalWidth ? logo : null)));
      resize(); bind(0, 0, 0); schedule();
    };
    if (logo.complete && logo.naturalWidth) start(); else { logo.onload = start; logo.onerror = start; }

    const onVis = () => { if (document.hidden) window.clearTimeout(timer); else if (!busy) schedule(); };
    document.addEventListener('visibilitychange', onVis); window.addEventListener('resize', resize);
    return () => { alive = false; cancelAnimationFrame(raf); window.clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', resize); };
  }, [ownPhoto, count, plain, stillPhoto]);

  const [title, desc] = SLIDES[shown][lang];
  const words = (s: string, base: number) => s.split(' ').map((wd, i) => (
    <span key={i} className="lum-word" style={{ transitionDelay: `${base + i * 60}ms` }}>{wd}&nbsp;</span>
  ));

  return (
    <div className={`lumina lumina--${tone}${prominent ? ' lumina--hero' : ''}`} aria-hidden="true">
      {stillPhoto
        ? <img className="lumina-photo" src={plain ? '/slides/own-plain.jpg' : '/slides/own.jpg'} alt="" />
        : <canvas ref={canvasRef} className="lumina-canvas" />}
      <div className="lumina-scrim" />
      {ownPhoto && !compact && <Suspense fallback={null}><SkySparkles /></Suspense>}
      <div className={`lumina-caption${textIn ? ' is-in' : ''}`}>
        {!ownPhoto && <div className="lumina-count" dir="ltr"><b>{String(idx + 1).padStart(2, '0')}</b><span> / {String(SLIDE_COUNT).padStart(2, '0')}</span></div>}
        <div className="lumina-title">{words(title, 0)}</div>
        <div className="lumina-desc">{words(desc, 160)}</div>
      </div>
      {!ownPhoto && <div className="lumina-nav">
        {SLIDES.map((_, i) => (
          <button key={i} type="button" tabIndex={-1} className={i === idx ? 'on' : ''} onClick={() => goRef.current(i)} aria-label={String(i + 1)} />
        ))}
      </div>}
    </div>
  );
}
