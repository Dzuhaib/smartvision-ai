import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface QuantumWelcomePayload {
  mode: 'signup' | 'login';
  userName: string;
  vaultId: string;
  savedReportsCount: number;
}

interface QuantumWelcomeOverlayProps extends QuantumWelcomePayload {
  onComplete: () => void;
}

interface PetalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  flutterPhase: number;
  flutterSpeed: number;
  color: string;
  highlight: string;
  alpha: number;
  decay: number;
}

interface ZariParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  length: number;
  angle: number;
  spin: number;
  color: string;
  kind: 'ribbon' | 'spark' | 'orb';
  shimmerPhase: number;
  alpha: number;
  decay: number;
}

interface StardustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  twinklePhase: number;
  alpha: number;
  decay: number;
}

const SIGNUP_DURATION_MS = 9000;
const LOGIN_DURATION_MS = 8500;

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function easeInOutQuad(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 2 * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

function drawHexagon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation = -Math.PI / 2
) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = rotation + (i * Math.PI) / 3;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export const QuantumWelcomeOverlay: React.FC<QuantumWelcomeOverlayProps> = ({
  mode,
  userName,
  vaultId,
  savedReportsCount,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  const [phaseStage, setPhaseStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const totalDuration =
    mode === 'signup' ? SIGNUP_DURATION_MS : LOGIN_DURATION_MS;

  const finishImmediately = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    onCompleteRef.current();
  }, []);

  // Built-in Sci-Fi + Royal Web Audio Synthesizer (zero external audio files)
  useEffect(() => {
    let audioCtx: AudioContext | null = null;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;

      if (!AudioCtor) return;
      audioCtx = new AudioCtor();

      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => undefined);
      }

      const now = audioCtx.currentTime;

      if (mode === 'signup') {
        // Sub-bass ignition swell: 110Hz -> 220Hz
        const subOsc = audioCtx.createOscillator();
        const subGain = audioCtx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(110, now);
        subOsc.frequency.exponentialRampToValueAtTime(220, now + 1.4);

        subGain.gain.setValueAtTime(0.0001, now);
        subGain.gain.linearRampToValueAtTime(0.14, now + 0.25);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

        subOsc.connect(subGain);
        subGain.connect(audioCtx.destination);
        subOsc.start(now);
        subOsc.stop(now + 1.95);

        // Warm triangle harmonic layer
        const harmonicOsc = audioCtx.createOscillator();
        const harmonicGain = audioCtx.createGain();
        harmonicOsc.type = 'triangle';
        harmonicOsc.frequency.setValueAtTime(220, now);
        harmonicOsc.frequency.exponentialRampToValueAtTime(440, now + 1.3);
        harmonicGain.gain.setValueAtTime(0.0001, now);
        harmonicGain.gain.linearRampToValueAtTime(0.045, now + 0.3);
        harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
        harmonicOsc.connect(harmonicGain);
        harmonicGain.connect(audioCtx.destination);
        harmonicOsc.start(now);
        harmonicOsc.stop(now + 1.85);

        // Ascending 3-note crystalline neural chime: C5 -> E5 -> C6 + Royal Unlock Accent at 2.8s
        const notes = [
          { freq: 523.25, offset: 0.25, dur: 0.75, peak: 0.085 },
          { freq: 659.25, offset: 0.65, dur: 0.85, peak: 0.09 },
          { freq: 1046.5, offset: 1.15, dur: 1.0, peak: 0.095 },
          { freq: 1318.51, offset: 2.8, dur: 1.25, peak: 0.08 },
        ];

        notes.forEach(({ freq, offset, dur, peak }) => {
          if (!audioCtx) return;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + offset);

          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(peak, now + offset + 0.035);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.05);
        });
      } else {
        // Metallic vault-click transient
        const clickOsc = audioCtx.createOscillator();
        const clickGain = audioCtx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(1320, now);
        clickOsc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
        clickGain.gain.setValueAtTime(0.08, now);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        clickOsc.connect(clickGain);
        clickGain.connect(audioCtx.destination);
        clickOsc.start(now);
        clickOsc.stop(now + 0.08);

        // Fast dual-tone biometric chime: D5 -> A5 + Verified resonance at 2.6s
        const tones = [
          { freq: 587.33, offset: 0.12, dur: 0.55, peak: 0.08 },
          { freq: 880.0, offset: 0.36, dur: 0.72, peak: 0.09 },
          { freq: 1174.66, offset: 2.6, dur: 0.95, peak: 0.075 },
        ];

        tones.forEach(({ freq, offset, dur, peak }) => {
          if (!audioCtx) return;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + offset);
          gain.gain.setValueAtTime(0.0001, now + offset);
          gain.gain.linearRampToValueAtTime(peak, now + offset + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.05);
        });
      }
    } catch {
      // Gracefully ignore AudioContext restrictions
    }

    return () => {
      if (audioCtx) {
        audioCtx.close().catch(() => undefined);
      }
    };
  }, [mode]);

  // Keyboard skip (Escape, Enter, Space) + Auto-completion timer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishImmediately();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    timerRef.current = window.setTimeout(() => {
      finishImmediately();
    }, totalDuration);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [totalDuration, finishImmediately]);

  // 60fps HTML5 Canvas Multi-Stage Choreography (8.5s - 9.0s)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const startTime = performance.now();
    let lastFrameTime = startTime;
    let lastWaveEmitMs = 0;
    let currentSubtitleStage: 0 | 1 | 2 = 0;

    const petals: PetalParticle[] = [];
    const zariSparks: ZariParticle[] = [];
    const cyanStardust: StardustParticle[] = [];
    let shockwaveBurstTriggered = false;

    const petalPalettes = [
      { color: '#F43F5E', highlight: '#FDA4AF' }, // Crimson Rose
      { color: '#E11D48', highlight: '#FECDD3' }, // Deep Rose
      { color: '#FF9500', highlight: '#C7D2FE' }, // Warm Marigold
      { color: '#818CF8', highlight: '#C7D2FE' }, // Golden Marigold
    ];
    const zariColors = ['#FFD700', '#FFB703', '#C7D2FE', '#FFFBEB'];
    const cyanColors = ['#00F5D4', '#818CF8', '#A5F3FC', '#FFFFFF'];

    const spawnPetalWave = (
      cx: number,
      cy: number,
      count: number,
      spreadTop = false
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = spreadTop
          ? -Math.PI + Math.random() * Math.PI * 2
          : (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = spreadTop
          ? 120 + Math.random() * 260
          : 170 + Math.random() * 340;
        const palette = petalPalettes[(i + Math.floor(Math.random() * 4)) % petalPalettes.length];
        const spawnX = spreadTop
          ? cx + (Math.random() - 0.5) * width * 0.72
          : cx + Math.cos(angle) * 26;
        const spawnY = spreadTop
          ? -20 + Math.random() * (height * 0.25)
          : cy + Math.sin(angle) * 26;

        petals.push({
          x: spawnX,
          y: spawnY,
          vx: spreadTop ? (Math.random() - 0.5) * 90 : Math.cos(angle) * speed,
          vy: spreadTop
            ? 55 + Math.random() * 95
            : Math.sin(angle) * speed - 95 - Math.random() * 85,
          size: 8 + Math.random() * 10,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 2.8,
          flutterPhase: Math.random() * Math.PI * 2,
          flutterSpeed: 2.6 + Math.random() * 3.6,
          color: palette.color,
          highlight: palette.highlight,
          alpha: 0.96,
          decay: 0.11 + Math.random() * 0.08,
        });
      }
    };

    const spawnZariWave = (
      cx: number,
      cy: number,
      count: number,
      highVelocity = false
    ) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = highVelocity
          ? 200 + Math.random() * 440
          : 130 + Math.random() * 340;
        const mod = i % 5;
        const kind: ZariParticle['kind'] =
          mod === 0 ? 'ribbon' : mod === 1 ? 'orb' : 'spark';
        zariSparks.push({
          x: cx + (Math.random() - 0.5) * 32,
          y: cy + (Math.random() - 0.5) * 32,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (highVelocity ? 10 : 40),
          size:
            kind === 'ribbon'
              ? 2.2 + Math.random() * 1.5
              : kind === 'orb'
              ? 3.2 + Math.random() * 2.6
              : 1.6 + Math.random() * 2.2,
          length: kind === 'ribbon' ? 16 + Math.random() * 18 : 8 + Math.random() * 8,
          angle,
          spin: (Math.random() - 0.5) * 6,
          color: zariColors[i % zariColors.length],
          kind,
          shimmerPhase: Math.random() * Math.PI * 2,
          alpha: 1,
          decay: highVelocity
            ? 0.22 + Math.random() * 0.16
            : 0.15 + Math.random() * 0.14,
        });
      }
    };

    const spawnCyanStardustWave = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 150 + Math.random() * 390;
        cyanStardust.push({
          x: cx + Math.cos(angle) * 24,
          y: cy + Math.sin(angle) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 1.6 + Math.random() * 2.8,
          color: cyanColors[i % cyanColors.length],
          twinklePhase: Math.random() * Math.PI * 2,
          alpha: 0.98,
          decay: 0.22 + Math.random() * 0.18,
        });
      }
    };

    const renderFrame = (now: number) => {
      if (completedRef.current) return;

      const elapsedMs = now - startTime;
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      const cx = width / 2;
      const cy = height / 2;
      const baseScale = Math.min(width, height);
      const portalRadius = Math.max(160, Math.min(300, baseScale * 0.33));

      // Sync linear 0 -> 100% progress bar
      const progressRatio = Math.max(0, Math.min(1, elapsedMs / totalDuration));
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${(progressRatio * 100).toFixed(2)}%`;
      }

      // Sync HUD subtitle phase transitions cleanly
      if (mode === 'signup') {
        const nextStage: 0 | 1 | 2 =
          elapsedMs < 1400 ? 0 : elapsedMs < 2800 ? 1 : 2;
        if (nextStage !== currentSubtitleStage) {
          currentSubtitleStage = nextStage;
          setPhaseStage(nextStage);
        }
      } else {
        const nextStage: 0 | 1 | 2 = elapsedMs < 2600 ? 0 : 2;
        if (nextStage !== currentSubtitleStage) {
          currentSubtitleStage = nextStage;
          setPhaseStage(nextStage);
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Rich central additive ambient light wash inside canvas
      const ambientGrad = ctx.createRadialGradient(
        cx,
        cy,
        8,
        cx,
        cy,
        portalRadius * 2.7
      );
      if (mode === 'signup') {
        ambientGrad.addColorStop(0, 'rgba(0, 245, 212, 0.24)');
        ambientGrad.addColorStop(0.38, 'rgba(255, 215, 0, 0.14)');
        ambientGrad.addColorStop(0.7, 'rgba(255, 92, 0, 0.06)');
        ambientGrad.addColorStop(1, 'rgba(6, 7, 11, 0)');
      } else {
        ambientGrad.addColorStop(0, 'rgba(0, 245, 212, 0.26)');
        ambientGrad.addColorStop(0.42, 'rgba(129,140,248, 0.12)');
        ambientGrad.addColorStop(0.72, 'rgba(255, 183, 3, 0.07)');
        ambientGrad.addColorStop(1, 'rgba(6, 7, 11, 0)');
      }
      ctx.fillStyle = ambientGrad;
      ctx.fillRect(0, 0, width, height);

      if (mode === 'signup') {
        // Phase 1: 0.0s - 2.8s Quantum Portal Ignition
        const ignitionProgress = easeOutCubic(elapsedMs / 2800);
        const spinBoost =
          elapsedMs < 2800 ? 0.6 + 1.5 * easeInOutQuad(elapsedMs / 2800) : 1.05;

        // Luminous additive radial light beams
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(cx, cy);
        const beamSpin = elapsedMs * 0.00028;
        for (let b = 0; b < 16; b++) {
          const angle = beamSpin + (b * Math.PI * 2) / 16;
          const beamLen = portalRadius * (1.55 + 0.45 * ignitionProgress);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(angle) * beamLen, Math.sin(angle) * beamLen);
          ctx.strokeStyle =
            b % 2 === 0
              ? `rgba(0, 245, 212, ${0.18 * ignitionProgress})`
              : `rgba(255, 215, 0, ${0.16 * ignitionProgress})`;
          ctx.lineWidth = b % 4 === 0 ? 2.4 : 1.3;
          ctx.stroke();
        }
        ctx.restore();

        // Concentric segmented holographic rings (additive glow)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rings = [
          {
            r: portalRadius * (0.46 + 0.46 * ignitionProgress),
            speed: 0.0011 * spinBoost,
            color: '#00F5D4',
            segments: 6,
            width: 2.6,
          },
          {
            r: portalRadius * (0.68 + 0.36 * ignitionProgress),
            speed: -0.0009 * spinBoost,
            color: '#FFD700',
            segments: 8,
            width: 2.4,
          },
          {
            r: portalRadius * (0.92 + 0.28 * ignitionProgress),
            speed: 0.0007 * spinBoost,
            color: '#818CF8',
            segments: 12,
            width: 1.8,
          },
          {
            r: portalRadius * (1.14 + 0.22 * ignitionProgress),
            speed: -0.0005 * spinBoost,
            color: '#FFB703',
            segments: 5,
            width: 1.8,
          },
        ];

        rings.forEach((ring, idx) => {
          ctx.save();
          ctx.translate(cx, cy);
          const alignOffset =
            elapsedMs >= 2800 ? 0 : (1 - ignitionProgress) * 1.8;
          ctx.rotate(
            elapsedMs * ring.speed + alignOffset * (idx % 2 === 0 ? 1 : -1)
          );

          const segArc = (Math.PI * 2) / ring.segments;
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = ring.width;
          ctx.globalAlpha = 0.45 + 0.48 * ignitionProgress;

          for (let s = 0; s < ring.segments; s++) {
            const startA = s * segArc + 0.07;
            const endA = (s + 1) * segArc - 0.13;
            ctx.beginPath();
            ctx.arc(0, 0, ring.r, startA, endA);
            ctx.stroke();
          }

          // White-hot inner highlight stroke on first two rings
          if (idx < 2) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.lineWidth = 0.9;
            for (let s = 0; s < ring.segments; s++) {
              const startA = s * segArc + 0.12;
              const endA = (s + 1) * segArc - 0.18;
              ctx.beginPath();
              ctx.arc(0, 0, ring.r, startA, endA);
              ctx.stroke();
            }
          }

          // Telemetry tick marks
          if (idx === 1 || idx === 2) {
            const ticks = 48;
            for (let t = 0; t < ticks; t++) {
              const a = (t * Math.PI * 2) / ticks;
              const inner = ring.r - 6;
              const outer = ring.r + (t % 4 === 0 ? 9 : 4);
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
              ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
              ctx.strokeStyle = idx === 1 ? '#FFD700' : '#00F5D4';
              ctx.lineWidth = t % 4 === 0 ? 1.6 : 0.9;
              ctx.globalAlpha = 0.6 * ignitionProgress;
              ctx.stroke();
            }
          }
          ctx.restore();
        });
        ctx.restore();

        // Phase 2 (2.8s - 3.5s): Triple Expanding Cyan-Gold Shockwave Rings
        if (elapsedMs >= 2800 && !shockwaveBurstTriggered) {
          shockwaveBurstTriggered = true;
          spawnPetalWave(cx, cy, 46, false);
          spawnZariWave(cx, cy, 60, false);
          lastWaveEmitMs = elapsedMs;
        }

        if (elapsedMs >= 2800 && elapsedMs <= 4100) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          [0, 180, 360].forEach((delay, waveIdx) => {
            const waveElapsed = elapsedMs - 2800 - delay;
            if (waveElapsed <= 0 || waveElapsed > 900) return;
            const p = waveElapsed / 900;
            const fade = 1 - p;
            const shockR =
              portalRadius * 0.75 + p * Math.max(width, height) * 0.72;

            ctx.beginPath();
            ctx.arc(cx, cy, shockR, 0, Math.PI * 2);
            ctx.strokeStyle =
              waveIdx === 1
                ? `rgba(255, 215, 0, ${fade * 0.85})`
                : `rgba(0, 245, 212, ${fade * 0.85})`;
            ctx.lineWidth = (4.5 - waveIdx * 0.8) * fade;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(cx, cy, shockR * 0.96, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${fade * 0.5})`;
            ctx.lineWidth = 1.5 * fade;
            ctx.stroke();
          });
          ctx.restore();
        }

        // Phase 3 (3.5s - 9.0s): Continuous Royal Flower Petals & Sunehri Zari Shower
        if (elapsedMs >= 3200 && elapsedMs <= 8650 && elapsedMs - lastWaveEmitMs >= 320) {
          lastWaveEmitMs = elapsedMs;
          spawnPetalWave(cx, cy, 10, true);
          spawnPetalWave(cx, cy, 8, false);
          spawnZariWave(cx, cy, 22, false);
        }

        // Render Flower Petals
        for (let i = petals.length - 1; i >= 0; i--) {
          const p = petals[i];
          p.vx *= 1 - 0.9 * dt;
          p.vy = p.vy * (1 - 0.8 * dt) + 125 * dt;
          p.x += p.vx * dt + Math.sin(p.flutterPhase) * 30 * dt;
          p.y += p.vy * dt;
          p.rotation += p.vRot * dt;
          p.flutterPhase += p.flutterSpeed * dt;
          p.alpha -= p.decay * dt;

          if (p.alpha <= 0.02 || p.y > height + 50) {
            petals.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          const tiltScale = 0.45 + 0.55 * Math.abs(Math.cos(p.flutterPhase));
          ctx.scale(1, tiltScale);
          ctx.globalAlpha = Math.max(0, p.alpha);

          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.bezierCurveTo(
            p.size * 0.85,
            -p.size * 0.55,
            p.size * 0.75,
            p.size * 0.75,
            0,
            p.size
          );
          ctx.bezierCurveTo(
            -p.size * 0.75,
            p.size * 0.75,
            -p.size * 0.85,
            -p.size * 0.55,
            0,
            -p.size
          );
          ctx.fillStyle = p.color;
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(
            0,
            -p.size * 0.25,
            p.size * 0.3,
            p.size * 0.44,
            0,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = p.highlight;
          ctx.globalAlpha = Math.max(0, p.alpha * 0.65);
          ctx.fill();
          ctx.restore();
        }

        // Render Gleaming Metallic Gold Zari Ribbons, Sparks & Orbs (Additive)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = zariSparks.length - 1; i >= 0; i--) {
          const z = zariSparks[i];
          z.vx *= 1 - 1.05 * dt;
          z.vy = z.vy * (1 - 0.95 * dt) + 105 * dt;
          z.x += z.vx * dt;
          z.y += z.vy * dt;
          z.angle += z.spin * dt;
          z.shimmerPhase += 8.5 * dt;
          z.alpha -= z.decay * dt;

          if (z.alpha <= 0.02 || z.y > height + 60) {
            zariSparks.splice(i, 1);
            continue;
          }

          const shimmer = 0.58 + 0.42 * Math.sin(z.shimmerPhase);
          ctx.save();
          ctx.translate(z.x, z.y);
          ctx.rotate(z.angle);
          ctx.globalAlpha = Math.max(0, z.alpha * shimmer);
          ctx.strokeStyle = z.color;
          ctx.fillStyle = z.color;

          if (z.kind === 'ribbon') {
            ctx.lineWidth = z.size;
            ctx.beginPath();
            ctx.moveTo(-z.length * 0.5, 0);
            ctx.quadraticCurveTo(
              0,
              Math.sin(z.shimmerPhase) * 5,
              z.length * 0.5,
              0
            );
            ctx.stroke();
          } else if (z.kind === 'orb') {
            const orbGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, z.size * 2.8);
            orbGrad.addColorStop(0, '#FFFFFF');
            orbGrad.addColorStop(0.35, z.color);
            orbGrad.addColorStop(1, 'rgba(255, 215, 0, 0)');
            ctx.fillStyle = orbGrad;
            ctx.beginPath();
            ctx.arc(0, 0, z.size * 2.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, z.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      } else {
        // TRACK B: RETURNING USER LOGIN (8.5 seconds total)
        // Phase 1 (0.0s - 2.6s): Deep Biometric Laser Scan
        const scanScale = easeOutCubic(elapsedMs / 1800);
        const shieldRadius = portalRadius * (0.76 + 0.2 * scanScale);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Outer rotating telemetry arcs (#00F5D4, #FFD700, #FF9500)
        const arcs = [
          { r: shieldRadius * 1.24, speed: 0.0014, color: '#00F5D4', count: 3, width: 2.5 },
          { r: shieldRadius * 1.4, speed: -0.001, color: '#FFD700', count: 4, width: 2.2 },
          { r: shieldRadius * 1.56, speed: 0.0007, color: '#FF9500', count: 6, width: 1.5 },
        ];
        arcs.forEach((arc) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(elapsedMs * arc.speed);
          ctx.strokeStyle = arc.color;
          ctx.lineWidth = arc.width;
          ctx.globalAlpha = 0.48 + 0.45 * scanScale;
          const step = (Math.PI * 2) / arc.count;
          for (let a = 0; a < arc.count; a++) {
            ctx.beginPath();
            ctx.arc(0, 0, arc.r, a * step + 0.1, (a + 1) * step - 0.28);
            ctx.stroke();
          }
          ctx.restore();
        });

        // Double Hexagonal Vault Shields
        ctx.save();
        drawHexagon(ctx, cx, cy, shieldRadius);
        ctx.strokeStyle = elapsedMs >= 2600 ? '#818CF8' : '#00F5D4';
        ctx.lineWidth = 2.8;
        ctx.globalAlpha = 0.65 + 0.35 * scanScale;
        ctx.stroke();

        drawHexagon(ctx, cx, cy, shieldRadius * 0.85, -Math.PI / 2 + elapsedMs * 0.00025);
        ctx.strokeStyle =
          elapsedMs >= 2600
            ? 'rgba(255, 215, 0, 0.65)'
            : 'rgba(129,140,248, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Sweeping horizontal + radial biometric laser scan lines during 0.0s - 2.65s
        if (elapsedMs <= 2750) {
          drawHexagon(ctx, cx, cy, shieldRadius * 0.96);
          ctx.clip();
          // Smooth ping-pong sweep up and down twice
          const sweepCycle = (elapsedMs / 1300) % 2;
          const sweepRatio = sweepCycle <= 1 ? sweepCycle : 2 - sweepCycle;
          const scanY = cy - shieldRadius + sweepRatio * (shieldRadius * 2);

          const beamGrad = ctx.createLinearGradient(0, scanY - 32, 0, scanY + 32);
          beamGrad.addColorStop(0, 'rgba(0, 245, 212, 0)');
          beamGrad.addColorStop(0.5, 'rgba(0, 245, 212, 0.55)');
          beamGrad.addColorStop(1, 'rgba(129,140,248, 0)');
          ctx.fillStyle = beamGrad;
          ctx.fillRect(cx - shieldRadius, scanY - 32, shieldRadius * 2, 64);

          ctx.beginPath();
          ctx.moveTo(cx - shieldRadius, scanY);
          ctx.lineTo(cx + shieldRadius, scanY);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.2;
          ctx.stroke();

          // Radial radar sweep beam
          const radarAngle = elapsedMs * 0.0036;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(
            cx + Math.cos(radarAngle) * shieldRadius,
            cy + Math.sin(radarAngle) * shieldRadius
          );
          ctx.strokeStyle = 'rgba(0, 245, 212, 0.75)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
        ctx.restore();

        // Phase 2 (2.6s - 3.3s): Identity Verified Pulse & Initial Burst
        if (elapsedMs >= 2600 && !shockwaveBurstTriggered) {
          shockwaveBurstTriggered = true;
          spawnZariWave(cx, cy, 56, true);
          spawnCyanStardustWave(cx, cy, 52);
          lastWaveEmitMs = elapsedMs;
        }

        if (elapsedMs >= 2600 && elapsedMs <= 3700) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          [0, 180].forEach((delay, idx) => {
            const wElapsed = elapsedMs - 2600 - delay;
            if (wElapsed <= 0 || wElapsed > 950) return;
            const p = wElapsed / 950;
            const fade = 1 - p;
            const pulseR = shieldRadius + p * Math.max(width, height) * 0.55;

            drawHexagon(ctx, cx, cy, pulseR);
            ctx.strokeStyle =
              idx === 0
                ? `rgba(129,140,248, ${fade * 0.9})`
                : `rgba(255, 215, 0, ${fade * 0.75})`;
            ctx.lineWidth = 4 * fade;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(cx, cy, pulseR * 1.12, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 245, 212, ${fade * 0.75})`;
            ctx.lineWidth = 2.4 * fade;
            ctx.stroke();
          });
          ctx.restore();
        }

        // Phase 3 (3.3s - 8.5s): Continuous Golden Zari & Cyan Stardust Vortex
        if (elapsedMs >= 3000 && elapsedMs <= 8150 && elapsedMs - lastWaveEmitMs >= 340) {
          lastWaveEmitMs = elapsedMs;
          spawnZariWave(cx, cy, 18, true);
          spawnCyanStardustWave(cx, cy, 16);
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = zariSparks.length - 1; i >= 0; i--) {
          const z = zariSparks[i];
          const dx = z.x - cx;
          const dy = z.y - cy;
          z.vx += -dy * 0.36 * dt;
          z.vy += dx * 0.36 * dt;
          z.vx *= 1 - 0.95 * dt;
          z.vy *= 1 - 0.95 * dt;
          z.x += z.vx * dt;
          z.y += z.vy * dt;
          z.shimmerPhase += 11 * dt;
          z.alpha -= z.decay * dt;

          if (z.alpha <= 0.02) {
            zariSparks.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(
            0,
            z.alpha * (0.65 + 0.35 * Math.sin(z.shimmerPhase))
          );
          ctx.strokeStyle = z.color;
          ctx.lineWidth = z.size;
          ctx.beginPath();
          ctx.moveTo(z.x, z.y);
          ctx.lineTo(z.x - z.vx * 0.032, z.y - z.vy * 0.032);
          ctx.stroke();
          ctx.restore();
        }

        for (let i = cyanStardust.length - 1; i >= 0; i--) {
          const s = cyanStardust[i];
          const dx = s.x - cx;
          const dy = s.y - cy;
          s.vx += -dy * 0.52 * dt;
          s.vy += dx * 0.52 * dt;
          s.vx *= 1 - 0.85 * dt;
          s.vy *= 1 - 0.85 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.twinklePhase += 9.5 * dt;
          s.alpha -= s.decay * dt;

          if (s.alpha <= 0.02) {
            cyanStardust.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.max(
            0,
            s.alpha * (0.62 + 0.38 * Math.sin(s.twinklePhase))
          );
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }

      rafRef.current = requestAnimationFrame(renderFrame);
    };

    rafRef.current = requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [mode, totalDuration]);

  const isSignup = mode === 'signup';
  const badgeText = isSignup
    ? 'QUANTUM VAULT INITIALIZED · ACCESS GRANTED'
    : 'BIOMETRIC IDENTITY VERIFIED · VAULT RESTORED';
  const headingText = isSignup
    ? `Welcome, ${userName}`
    : `Welcome Back, ${userName}`;

  const subtitleText = isSignup
    ? phaseStage === 0
      ? 'Initializing Quantum Vault...'
      : phaseStage === 1
      ? 'Encrypting Private Workspace...'
      : `Private Vault ID: ${vaultId} · Free Checkup (Q1–Q4) Unlocked`
    : phaseStage === 0
    ? 'Scanning Biometric Identity...'
    : `${savedReportsCount} ${
        savedReportsCount === 1 ? 'Saved Report' : 'Saved Reports'
      } Synced · Encrypted Session Active`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headingText}
      onClick={finishImmediately}
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#050508]/95 p-4 sm:p-6 backdrop-blur-xl select-none cursor-pointer"
    >
      {/* Rich Multi-Layer Ambient Lighting Halos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(129,140,248, 0.24) 0%, rgba(129,140,248, 0.2) 34%, rgba(99,102,241, 0.14) 60%, rgba(5, 5, 8, 0) 84%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-[520px] w-[520px] rounded-full opacity-90"
        style={{
          background:
            'radial-gradient(circle, rgba(129,140,248, 0.24) 0%, rgba(99,102,241, 0.12) 42%, rgba(5, 5, 8, 0) 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-[540px] w-[540px] rounded-full opacity-90"
        style={{
          background:
            'radial-gradient(circle, rgba(129,140,248, 0.26) 0%, rgba(244, 63, 94, 0.12) 44%, rgba(5, 5, 8, 0) 74%)',
        }}
      />

      {/* 60FPS Full-Viewport Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Upgraded Luminous Obsidian + Prism Holographic HUD Card */}
      <div className="sv-surface-elevated beam-prism-8 beam-thick beam-fast relative z-10 w-full max-w-lg rounded-2xl px-6 py-7 sm:px-8 sm:py-9 text-center shadow-[0_0_65px_rgba(129,140,248,0.25),0_0_95px_rgba(99,102,241,0.2)] backdrop-blur-md">
        <div className="relative z-10">
          {/* Top Glowing Pill Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#818CF8]/55 bg-[#050508]/90 px-4 py-1.5 shadow-[0_0_28px_rgba(129,140,248,0.28)]">
            <span className="h-2 w-2 rounded-full bg-[#818CF8] shadow-[0_0_10px_#818CF8] animate-pulse" />
            <span className="font-mono text-[10px] sm:text-[11px] font-bold tracking-wider text-[#A5B4FC]">
              {badgeText}
            </span>
          </div>

          {/* Main Heading */}
          <h1
            className="mt-5 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white text-balance"
            style={{
              textShadow:
                '0 0 28px rgba(129,140,248, 0.42), 0 0 48px rgba(99,102,241, 0.26)',
            }}
          >
            {headingText}
          </h1>

          {/* Subtitle Status Line */}
          <p className="mt-3 font-mono text-xs sm:text-sm font-medium text-[#E2E8F0] tabular-nums min-h-[1.25rem]">
            {subtitleText}
          </p>

          {/* Bottom Steady Progress Bar with White-Gold Leading Spark Tip */}
          <div className="mt-6 h-2 w-full rounded-full bg-white/[0.12] p-[1px] shadow-inner">
            <div
              ref={progressBarRef}
              className="relative h-full rounded-full bg-gradient-to-r from-[#6366F1] via-[#A5B4FC] to-[#818CF8]"
              style={{ width: '0%' }}
            >
              <span
                aria-hidden="true"
                className="sv-keep-light pointer-events-none absolute right-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_#FFFFFF,0_0_20px_#A5B4FC,0_0_28px_#818CF8]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tap-to-Skip Hint */}
      <p className="pointer-events-none absolute bottom-6 inset-x-0 text-center font-mono text-[11px] tracking-wide text-[#CBD5E1]/85">
        Tap anywhere to enter immediately
      </p>
    </div>
  );
};
