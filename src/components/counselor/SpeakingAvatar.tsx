import React, { useEffect, useRef, useState } from 'react';

interface SpeakingAvatarProps {
  src?: string;
  size?: number;
  className?: string;
  label?: string;
}

interface Particle {
  bx: number;
  by: number;
  sx: number;
  sy: number;
  color: string;
  r: number;
  phase: number;
  drift: number;
}

const SPEAK_MS = 4200;
const DISSOLVE_MS = 900;
const SCATTER_MS = 1500;
const REFORM_MS = 1600;
const CYCLE_MS = SPEAK_MS + DISSOLVE_MS + SCATTER_MS + REFORM_MS;

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export const SpeakingAvatar: React.FC<SpeakingAvatarProps> = ({
  src = '/fatima-hologram.jpg',
  size = 120,
  className = '',
  label = 'Fatima Zara',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (reduced) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const S = size * dpr;
    canvas.width = S;
    canvas.height = S;

    let particles: Particle[] = [];
    let raf = 0;
    let running = true;
    let started = 0;
    let image: HTMLImageElement | null = null;
    const mouse = { x: -9999, y: -9999, active: false };

    const buildParticles = (img: HTMLImageElement) => {
      const sample = 128;
      const off = document.createElement('canvas');
      off.width = sample;
      off.height = sample;
      const octx = off.getContext('2d');
      if (!octx) return;

      const iw = img.naturalWidth || img.width || sample;
      const ih = img.naturalHeight || img.height || sample;
      const scale = Math.max(sample / iw, sample / ih);
      octx.drawImage(img, (sample - iw * scale) / 2, (sample - ih * scale) / 2, iw * scale, ih * scale);

      const data = octx.getImageData(0, 0, sample, sample).data;
      const step = 2;
      const out: Particle[] = [];
      const tint = (v: number) => Math.round(v * 0.85 + 129 * 0.15);

      for (let y = 0; y < sample; y += step) {
        for (let x = 0; x < sample; x += step) {
          const i = (y * sample + x) * 4;
          if (data[i + 3] < 40) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < 30) continue;

          const bx = ((x + step / 2) / sample) * S;
          const by = ((y + step / 2) / sample) * S;
          const angle = Math.random() * Math.PI * 2;
          const dist =
            S *
            (Math.random() < 0.16
              ? 0.6 + Math.random() * 0.55
              : 0.08 + Math.random() * 0.42);

          out.push({
            bx,
            by,
            sx: S / 2 + Math.cos(angle) * dist,
            sy: S / 2 + Math.sin(angle) * dist,
            color: `rgb(${tint(r)},${tint(g)},${tint(b)})`,
            r: (0.85 + Math.min(1.5, lum / 190)) * (S / 240),
            phase: Math.random() * Math.PI * 2,
            drift: 0.2 + Math.random() * 0.45,
          });
        }
      }

      const max = size <= 100 ? 900 : 1700;
      if (out.length > max) {
        const stride = Math.ceil(out.length / max);
        particles = out.filter((_, i) => i % stride === 0);
      } else {
        particles = out;
      }
    };

    const drawCover = (img: HTMLImageElement, alpha: number, t: number) => {
      const bob = 1 + 0.014 * Math.sin(t * 0.0018);
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const sc = Math.max(S / iw, S / ih) * bob;
      const dw = iw * sc;
      const dh = ih * sc;
      const dy = Math.sin(t * 0.0014) * S * 0.004;

      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, alpha));
      ctx.drawImage(img, (S - dw) / 2, (S - dh) / 2 + dy, dw, dh);
      ctx.restore();
    };

    const render = (now: number) => {
      if (!running) return;
      if (!started) started = now;
      const t = now - started;
      const cycle = t % CYCLE_MS;

      let morph = 1;
      let imgAlpha = 1;
      let scatter = 0;

      if (cycle < SPEAK_MS) {
        morph = 1;
        imgAlpha = 1;
      } else if (cycle < SPEAK_MS + DISSOLVE_MS) {
        const p = (cycle - SPEAK_MS) / DISSOLVE_MS;
        morph = 1 - easeInOut(p);
        imgAlpha = 1 - p;
        scatter = p;
      } else if (cycle < SPEAK_MS + DISSOLVE_MS + SCATTER_MS) {
        morph = 0;
        imgAlpha = 0;
        scatter = 1;
      } else {
        const p = (cycle - SPEAK_MS - DISSOLVE_MS - SCATTER_MS) / REFORM_MS;
        morph = easeInOut(p);
        imgAlpha = p;
        scatter = 1 - p;
      }

      const speaking = cycle < SPEAK_MS ? 0.5 + 0.5 * Math.sin(t * 0.02) : 0;

      ctx.clearRect(0, 0, S, S);

      if (image) drawCover(image, imgAlpha, t);

      if (image && imgAlpha > 0.4) {
        const gx = S * 0.5;
        const gy = S * 0.63;
        const rad = S * (0.08 + 0.04 * speaking);
        const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
        const a = (0.14 + 0.22 * speaking) * imgAlpha;
        glow.addColorStop(0, `rgba(129,140,248,${a})`);
        glow.addColorStop(1, 'rgba(129,140,248,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(gx, gy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const baseDotAlpha = 1 - imgAlpha;
      const hologramAlpha = imgAlpha > 0.6 ? 0.06 + 0.05 * speaking : 0;
      const dotAlpha = Math.max(baseDotAlpha, hologramAlpha);

      if (dotAlpha > 0.012 && particles.length) {
        for (const p of particles) {
          const driftT = t * 0.001 * p.drift;
          const sx = p.sx + Math.cos(p.phase + driftT) * S * 0.022 * scatter;
          const sy = p.sy + Math.sin(p.phase + driftT * 1.3) * S * 0.022 * scatter;

          const nx = (p.bx - S * 0.5) / (S * 0.17);
          const ny = (p.by - S * 0.63) / (S * 0.11);
          const inMouth = nx * nx + ny * ny < 1;
          const mouthY = inMouth ? Math.sin(t * 0.02 + p.phase) * S * 0.014 * speaking : 0;
          const breathe = Math.sin(t * 0.0016 + p.phase) * S * 0.003;

          const fx = p.bx;
          const fy = p.by + mouthY + breathe;
          let x = sx + (fx - sx) * morph;
          let y = sy + (fy - sy) * morph;

          if (mouse.active && morph > 0.3) {
            const dx = x - mouse.x;
            const dy = y - mouse.y;
            const rad = S * 0.18;
            const d2 = dx * dx + dy * dy;
            if (d2 < rad * rad) {
              const d = Math.sqrt(d2) || 1;
              const f = (1 - d / rad) * S * 0.07 * morph;
              x += (dx / d) * f;
              y += (dy / d) * f;
            }
          }

          ctx.globalAlpha = Math.min(
            1,
            dotAlpha * (0.7 + 0.3 * Math.sin(t * 0.004 + p.phase)),
          );
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(
            x,
            y,
            p.r * (0.6 + 0.4 * morph) * (0.9 + 0.1 * Math.sin(t * 0.006 + p.phase)),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (imgAlpha > 0.4) {
        const cx = S / 2;
        const cy = S / 2;
        const R = S * 0.455;
        const bars = 44;
        ctx.save();
        ctx.strokeStyle = 'rgb(129,140,248)';
        ctx.lineWidth = Math.max(1, S * 0.004);
        for (let i = 0; i < bars; i++) {
          const angle = (i / bars) * Math.PI * 2;
          const v = 0.5 + 0.5 * Math.sin(t * 0.012 + i * 0.7);
          const len = S * (0.008 + 0.022 * v) * imgAlpha;
          const x1 = cx + Math.cos(angle) * R;
          const y1 = cy + Math.sin(angle) * R;
          const x2 = cx + Math.cos(angle) * (R + len);
          const y2 = cy + Math.sin(angle) * (R + len);
          ctx.globalAlpha = 0.32 * imgAlpha;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(render);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      started = 0;
      if (running) raf = requestAnimationFrame(render);
    };

    const img = new Image();
    image = img;
    img.onload = () => {
      buildParticles(img);
      start();
    };
    img.src = src;

    const wrap = wrapRef.current;
    let io: IntersectionObserver | null = null;
    if (wrap && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          running = visible && !document.hidden;
          if (running) start();
          else cancelAnimationFrame(raf);
        },
        { threshold: 0.15 },
      );
      io.observe(wrap);
    }

    const onVisibility = () => {
      running = !document.hidden;
      if (running) start();
      else cancelAnimationFrame(raf);
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scale = S / rect.width;
      mouse.x = (event.clientX - rect.left) * scale;
      mouse.y = (event.clientY - rect.top) * scale;
      mouse.active = true;
    };
    const onLeave = () => {
      mouse.active = false;
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, [src, size, reduced]);

  return (
    <div
      className={`relative ${className}`}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-2 rounded-full bg-indigo-500/20 blur-xl"
      />
      <div
        ref={wrapRef}
        className="relative h-full w-full overflow-hidden rounded-full border border-indigo-400/30 bg-[#050508] shadow-[0_0_30px_rgba(99,102,241,0.28)]"
      >
        {reduced ? (
          <img src={src} alt={label} className="h-full w-full object-cover" />
        ) : (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`${label} — speaking avatar`}
            className="h-full w-full"
          />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/10"
        />
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -bottom-1 mx-auto h-6 w-2/3 rounded-full bg-indigo-500/25 blur-md"
      />
    </div>
  );
};
