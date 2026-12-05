import React, { useEffect, useRef } from 'react';
import fatimaHologramImg from '../assets/images/fatima-hologram.jpg';

interface FatimaHologramCanvasProps {
  isSpeaking?: boolean;
  isListening?: boolean;
  mood?: string;
  className?: string;
  [key: string]: unknown;
}

interface LightParticle {
  homeX: number;
  homeY: number;
  scatterX: number;
  scatterY: number;
  swirlX: number;
  swirlY: number;
  color: string;
  size: number;
  phase: number;
}

interface AmbientSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  isGold: boolean;
  phase: number;
}

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export const FatimaHologramCanvas: React.FC<FatimaHologramCanvasProps> = ({
  isSpeaking = false,
  isListening = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStateRef = useRef({ isSpeaking, isListening });

  useEffect(() => {
    activeStateRef.current = { isSpeaking, isListening };
  }, [isSpeaking, isListening]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let loadedImg: HTMLImageElement | null = null;
    let featheredPortrait: HTMLCanvasElement | null = null;
    let portraitDrawRect = { x: 0, y: 0, w: 0, h: 0 };
    let particles: LightParticle[] = [];
    let ambientSparks: AmbientSpark[] = [];
    let builtForSize = '';

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = fatimaHologramImg;

    img.onerror = () => {
      if (!img.src.endsWith('/fatima-hologram.jpg')) {
        img.src = '/fatima-hologram.jpg';
      }
    };

    img.onload = () => {
      loadedImg = img;
      builtForSize = '';
    };

    const initAmbientSparks = (w: number, h: number) => {
      ambientSparks = Array.from({ length: 48 }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.18 - Math.random() * 0.35,
        size: 1.1 + Math.random() * 2.1,
        alpha: 0.25 + Math.random() * 0.55,
        isGold: i % 4 === 0,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const buildPortraitAndParticles = (w: number, h: number) => {
      if (!loadedImg || w < 20 || h < 20) return;

      const imgRatio = loadedImg.naturalWidth / Math.max(loadedImg.naturalHeight, 1);
      // Full vertical height framing so top hair & bottom shoulders/rings fill the chat height
      const drawH = h * 1.05;
      const drawW = drawH * imgRatio;
      const centerX = w * 0.72;
      const drawX = centerX - drawW * 0.5;
      const drawY = (h - drawH) * 0.5;

      portraitDrawRect = { x: drawX, y: drawY, w: drawW, h: drawH };

      // Create feathered portrait offscreen canvas so zero straight box borders ever appear
      const offW = Math.max(1, Math.round(drawW));
      const offH = Math.max(1, Math.round(drawH));
      const offCanvas = document.createElement('canvas');
      offCanvas.width = offW;
      offCanvas.height = offH;
      const offCtx = offCanvas.getContext('2d');
      if (!offCtx) return;

      offCtx.drawImage(loadedImg, 0, 0, offW, offH);

      // Softly fade only the outer edges while keeping her face & hair 100% bright
      offCtx.globalCompositeOperation = 'destination-out';

      const leftFade = offCtx.createLinearGradient(0, 0, offW * 0.22, 0);
      leftFade.addColorStop(0, 'rgba(0,0,0,1)');
      leftFade.addColorStop(1, 'rgba(0,0,0,0)');
      offCtx.fillStyle = leftFade;
      offCtx.fillRect(0, 0, offW * 0.22, offH);

      const rightFade = offCtx.createLinearGradient(offW * 0.84, 0, offW, 0);
      rightFade.addColorStop(0, 'rgba(0,0,0,0)');
      rightFade.addColorStop(1, 'rgba(0,0,0,1)');
      offCtx.fillStyle = rightFade;
      offCtx.fillRect(offW * 0.84, 0, offW * 0.16, offH);

      const topFade = offCtx.createLinearGradient(0, 0, 0, offH * 0.1);
      topFade.addColorStop(0, 'rgba(0,0,0,1)');
      topFade.addColorStop(1, 'rgba(0,0,0,0)');
      offCtx.fillStyle = topFade;
      offCtx.fillRect(0, 0, offW, offH * 0.1);

      const bottomFade = offCtx.createLinearGradient(0, offH * 0.88, 0, offH);
      bottomFade.addColorStop(0, 'rgba(0,0,0,0)');
      bottomFade.addColorStop(1, 'rgba(0,0,0,1)');
      offCtx.fillStyle = bottomFade;
      offCtx.fillRect(0, offH * 0.88, offW, offH * 0.12);

      offCtx.globalCompositeOperation = 'source-over';
      featheredPortrait = offCanvas;

      // Sample bright pixels from the portrait to build ~3,000 light-shatter particles
      try {
        const sampleW = 160;
        const sampleH = Math.max(80, Math.round(sampleW / imgRatio));
        const sampleCanvas = document.createElement('canvas');
        sampleCanvas.width = sampleW;
        sampleCanvas.height = sampleH;
        const sCtx = sampleCanvas.getContext('2d');
        if (sCtx) {
          sCtx.drawImage(loadedImg, 0, 0, sampleW, sampleH);
          const { data } = sCtx.getImageData(0, 0, sampleW, sampleH);
          const nextParticles: LightParticle[] = [];

          for (let sy = 2; sy < sampleH - 2; sy += 2) {
            for (let sx = 2; sx < sampleW - 2; sx += 2) {
              const idx = (sy * sampleW + sx) * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const brightness = r + g + b;

              if (brightness > 65) {
                const homeX = drawX + (sx / sampleW) * drawW;
                const homeY = drawY + (sy / sampleH) * drawH;

                // Spread particles across the ENTIRE chat box (especially left & bottom)
                const scatterX = w * (0.03 + Math.random() * 0.94);
                const scatterY = h * (0.04 + Math.random() * 0.92);

                const isGold = r > 140 && g > 100 && b < 150;
                const color = isGold
                  ? 'rgba(255, 196, 54, 0.95)'
                  : brightness > 480
                    ? 'rgba(180, 248, 255, 0.95)'
                    : 'rgba(0, 240, 255, 0.9)';

                nextParticles.push({
                  homeX,
                  homeY,
                  scatterX,
                  scatterY,
                  swirlX: (Math.random() - 0.65) * (w * 0.35),
                  swirlY: (Math.random() - 0.5) * (h * 0.35),
                  color,
                  size: brightness > 450 ? 2.1 : 1.5,
                  phase: Math.random() * Math.PI * 2,
                });
              }
            }
          }

          // Cap at ~3,200 particles for smooth 60fps performance
          if (nextParticles.length > 3200) {
            const step = Math.ceil(nextParticles.length / 3200);
            particles = nextParticles.filter((_, i) => i % step === 0);
          } else {
            particles = nextParticles;
          }
        }
      } catch {
        // Fallback synthetic particle cloud if pixel read is ever blocked
        particles = Array.from({ length: 1800 }, (_, i) => {
          const homeX = drawX + Math.random() * drawW;
          const homeY = drawY + Math.random() * drawH;
          return {
            homeX,
            homeY,
            scatterX: w * (0.03 + Math.random() * 0.94),
            scatterY: h * (0.04 + Math.random() * 0.92),
            swirlX: (Math.random() - 0.65) * (w * 0.3),
            swirlY: (Math.random() - 0.5) * (h * 0.3),
            color: i % 5 === 0 ? 'rgba(255, 196, 54, 0.9)' : 'rgba(0, 240, 255, 0.9)',
            size: 1.8,
            phase: Math.random() * Math.PI * 2,
          };
        });
      }

      builtForSize = `${w}x${h}`;
    };

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const newW = Math.floor(rect.width);
      const newH = Math.floor(rect.height);
      if (newW > 0 && newH > 0 && (newW !== width || newH !== height)) {
        width = newW;
        height = newH;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        initAmbientSparks(width, height);
        builtForSize = '';
      }
    };

    updateSize();
    const resizeObserver = new ResizeObserver(() => updateSize());
    resizeObserver.observe(container);
    window.addEventListener('resize', updateSize);

    const startTime = performance.now();

    const render = (now: number) => {
      if (width === 0 || height === 0) {
        updateSize();
      }
      if (loadedImg && width > 20 && height > 20 && builtForSize !== `${width}x${height}`) {
        buildPortraitAndParticles(width, height);
      }

      const elapsed = (now - startTime) / 1000;
      ctx.clearRect(0, 0, width, height);

      if (width > 0 && height > 0) {
        const { isSpeaking: speaking, isListening: listening } = activeStateRef.current;
        const boost = speaking || listening ? 1.25 : 1.0;

        // 1. Subtle ambient cyan & gold sparks across the entire chat (fills left dark space naturally)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const s of ambientSparks) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.y < -5) {
            s.y = height + 5;
            s.x = Math.random() * width;
          }
          if (s.x < -5) s.x = width + 5;
          if (s.x > width + 5) s.x = -5;

          const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 2.5 + s.phase);
          ctx.fillStyle = s.isGold
            ? `rgba(255, 190, 60, ${s.alpha * twinkle * 0.55})`
            : `rgba(0, 240, 255, ${s.alpha * twinkle * 0.55})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 2. 6.4-Second Cycle:
        //    0.0s -> 8.0s : Assembled Hologram (with floating, eye blink & orbital rings)
        //    4.0s -> 9.2s : Shatter into glowing light particles spreading across 100% of chat box
        //    5.2s -> 10.4s : Magnetic reassemble back into Fatima Zara portrait
        const CYCLE_DURATION = 10.4;
        const cycleTime = elapsed % CYCLE_DURATION;

        let portraitAlpha = 1;
        let dispersion = 0; // 0 = assembled, 1 = fully dispersed across chat

        if (cycleTime < 8.0) {
          portraitAlpha = 1;
          dispersion = 0;
        } else if (cycleTime < 9.2) {
          const t = (cycleTime - 8.0) / 1.2;
          dispersion = easeOutCubic(t);
          portraitAlpha = Math.max(0, 1 - t * 2.6);
        } else {
          const t = (cycleTime - 5.2) / 9.2;
          dispersion = 1 - easeInOutCubic(t);
          portraitAlpha = t > 0.62 ? (t - 0.62) / 0.38 : 0;
        }

        const floatY = Math.sin(elapsed * 2.1) * 5;

        // 3. Draw Rotating 3D Cyan/Gold Orbital Arcs behind hologram
        if (portraitAlpha > 0.05) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = portraitAlpha * 0.45 * boost;
          const ringCx = portraitDrawRect.x + portraitDrawRect.w * 0.52;
          const ringCy = portraitDrawRect.y + portraitDrawRect.h * 0.52 + floatY;
          const rx = portraitDrawRect.w * 0.44;
          const ry = portraitDrawRect.h * 0.16;

          ctx.translate(ringCx, ringCy);
          ctx.rotate(-0.38 + Math.sin(elapsed * 0.7) * 0.08);
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.75)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, elapsed * 1.1, elapsed * 1.1 + Math.PI * 1.45);
          ctx.stroke();

          ctx.rotate(0.76);
          ctx.strokeStyle = 'rgba(255, 190, 55, 0.65)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.92, ry * 0.85, 0, -elapsed * 0.9, -elapsed * 0.9 + Math.PI * 1.3);
          ctx.stroke();
          ctx.restore();
        }

        // 4. Draw Feathered Full-Height Portrait (when assembled)
        if (featheredPortrait && portraitAlpha > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = portraitAlpha;
          ctx.drawImage(
            featheredPortrait,
            portraitDrawRect.x,
            portraitDrawRect.y + floatY,
            portraitDrawRect.w,
            portraitDrawRect.h
          );

          // Natural Eye Blink every 3.4s
          const blinkCycle = elapsed % 3.4;
          if (blinkCycle > 3.22) {
            const blinkProgress = Math.sin(((blinkCycle - 3.22) / 0.18) * Math.PI);
            const eyeY = portraitDrawRect.y + portraitDrawRect.h * 0.345 + floatY;
            const leftEyeX = portraitDrawRect.x + portraitDrawRect.w * 0.47;
            const rightEyeX = portraitDrawRect.x + portraitDrawRect.w * 0.565;

            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = `rgba(4, 16, 32, ${0.88 * blinkProgress * portraitAlpha})`;
            ctx.beginPath();
            ctx.ellipse(leftEyeX, eyeY, portraitDrawRect.w * 0.026, portraitDrawRect.h * 0.014 * blinkProgress, 0, 0, Math.PI * 2);
            ctx.ellipse(rightEyeX, eyeY, portraitDrawRect.w * 0.025, portraitDrawRect.h * 0.014 * blinkProgress, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // 5. Draw Shattering & Reassembling Light Particles Across Entire Chat Box
        if (dispersion > 0.005 && particles.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          // Soft volumetric cyan/gold aura spreading across the chat during dispersion
          const glowIntensity = Math.sin(dispersion * Math.PI) * 0.24 * boost;
          if (glowIntensity > 0.005) {
            const chatGlow = ctx.createRadialGradient(
              width * 0.45,
              height * 0.5,
              10,
              width * 0.45,
              height * 0.5,
              width * 0.65
            );
            chatGlow.addColorStop(0, `rgba(0, 240, 255, ${glowIntensity})`);
            chatGlow.addColorStop(0.55, `rgba(255, 185, 50, ${glowIntensity * 0.55})`);
            chatGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = chatGlow;
            ctx.fillRect(0, 0, width, height);
          }

          const swirlArc = Math.sin(dispersion * Math.PI);
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const px =
              p.homeX +
              (p.scatterX - p.homeX) * dispersion +
              p.swirlX * swirlArc;
            const py =
              p.homeY +
              floatY * (1 - dispersion) +
              (p.scatterY - p.homeY) * dispersion +
              p.swirlY * swirlArc;

            const pulseSize = p.size * (1 + swirlArc * 0.85);
            ctx.fillStyle = p.color;
            ctx.fillRect(px, py, pulseSize, pulseSize);
          }
          ctx.restore();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

export default FatimaHologramCanvas;