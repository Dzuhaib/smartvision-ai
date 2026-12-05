import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  ChevronDown,
  GraduationCap,
  LifeBuoy,
  Lightbulb,
  Lock,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import {
  CounselorMode,
  Language,
} from '../types/career';
import { ASSET_PATHS, UI_COPY } from '../data/careerData';
import { telemetryStore } from '../services/telemetryStore';
import { VerifiedReviewsSection } from './VerifiedReviewsSection';

const HERO_ANIMATION_STYLES = `
  @keyframes svHeroAuraPulse {
    0%, 100% {
      opacity: 0.42;
    }
    50% {
      opacity: 1;
    }
  }

  @keyframes svHeroAuraSecondary {
    0%, 100% {
      opacity: 0.36;
    }
    50% {
      opacity: 1;
    }
  }

  @keyframes svHeroGridShimmer {
    0%, 100% {
      opacity: 0.16;
    }
    50% {
      opacity: 0.55;
    }
  }

  @keyframes svSectionBacklight {
    0%, 100% {
      opacity: 0.52;
    }
    50% {
      opacity: 1;
    }
  }

  @keyframes svOrbitRingCW {
    0% {
      transform: translate3d(0, 0, 0) rotate(-28deg) scaleY(0.58) rotateZ(0deg);
    }
    100% {
      transform: translate3d(0, 0, 0) rotate(-28deg) scaleY(0.58) rotateZ(360deg);
    }
  }

  @keyframes svOrbitRingCCW {
    0% {
      transform: translate3d(0, 0, 0) rotate(34deg) scaleY(0.58) rotateZ(360deg);
    }
    100% {
      transform: translate3d(0, 0, 0) rotate(34deg) scaleY(0.58) rotateZ(0deg);
    }
  }

  @keyframes svOrbitNodeA {
    0% {
      transform: translate3d(0, 0, 0) rotate(0deg) translateX(27px) rotate(0deg);
    }
    100% {
      transform: translate3d(0, 0, 0) rotate(360deg) translateX(27px) rotate(-360deg);
    }
  }

  @keyframes svOrbitNodeB {
    0% {
      transform: translate3d(0, 0, 0) rotate(360deg) translateX(23px) rotate(-360deg);
    }
    100% {
      transform: translate3d(0, 0, 0) rotate(0deg) translateX(23px) rotate(0deg);
    }
  }

  @keyframes svOrbitNodeC {
    0% {
      transform: translate3d(0, 0, 0) rotate(120deg) translateX(29px) rotate(-120deg);
    }
    100% {
      transform: translate3d(0, 0, 0) rotate(480deg) translateX(29px) rotate(-480deg);
    }
  }

  @keyframes svCoreGlyphPulse {
    0%, 100% {
      transform: scale3d(0.96, 0.96, 1);
      opacity: 0.9;
    }
    50% {
      transform: scale3d(1.1, 1.1, 1);
      opacity: 1;
    }
  }

  @keyframes svRadarSweep {
    0% {
      transform: translate3d(0, 0, 0) rotate(0deg);
    }
    100% {
      transform: translate3d(0, 0, 0) rotate(360deg);
    }
  }

  @keyframes svRadarReverse {
    0% {
      transform: translate3d(0, 0, 0) rotate(360deg);
    }
    100% {
      transform: translate3d(0, 0, 0) rotate(0deg);
    }
  }

  @keyframes svSonarRipple {
    0% {
      transform: scale3d(0.45, 0.45, 1);
      opacity: 0.95;
    }
    100% {
      transform: scale3d(1.16, 1.16, 1);
      opacity: 0;
    }
  }

  .sv-hero-orb-amber {
    background: radial-gradient(circle, rgba(216, 169, 91, 0.24) 0%, rgba(109, 74, 255, 0.12) 48%, transparent 74%);
    animation: svHeroAuraPulse 4.4s ease-in-out infinite;
    will-change: opacity;
  }

  .sv-hero-orb-cyan {
    background: radial-gradient(circle, rgba(139, 124, 255, 0.26) 0%, rgba(45, 212, 191, 0.14) 48%, transparent 74%);
    animation: svHeroAuraSecondary 5.2s ease-in-out infinite;
    will-change: opacity;
  }

  .sv-hero-grid-breath {
    background-image:
      linear-gradient(to right, rgba(139, 124, 255, 0.14) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(216, 169, 91, 0.12) 1px, transparent 1px);
    background-size: 38px 38px;
    mask-image: radial-gradient(ellipse 82% 72% at 50% 48%, #000 38%, transparent 84%);
    -webkit-mask-image: radial-gradient(ellipse 82% 72% at 50% 48%, #000 38%, transparent 84%);
    animation: svHeroGridShimmer 4.4s ease-in-out infinite;
    will-change: opacity;
  }

  /* Bright GPU Section Backlighting Behind Card Grids */
  .sv-section-backlight-dual {
    background:
      radial-gradient(ellipse 48% 58% at 24% 55%, rgba(139, 124, 255, 0.16) 0%, transparent 72%),
      radial-gradient(ellipse 48% 58% at 76% 55%, rgba(216, 169, 91, 0.15) 0%, transparent 72%);
    animation: svSectionBacklight 4.8s ease-in-out infinite;
    will-change: opacity;
  }

  .sv-section-backlight-cyan {
    background:
      radial-gradient(ellipse 62% 60% at 50% 56%, rgba(45, 212, 191, 0.14) 0%, rgba(139, 124, 255, 0.12) 45%, transparent 75%);
    animation: svSectionBacklight 4.6s ease-in-out infinite;
    will-change: opacity;
  }

  .sv-section-backlight-amber {
    background:
      radial-gradient(ellipse 55% 60% at 30% 52%, rgba(216, 169, 91, 0.18) 0%, transparent 72%),
      radial-gradient(ellipse 55% 60% at 72% 58%, rgba(45, 212, 191, 0.14) 0%, transparent 72%);
    animation: svSectionBacklight 5s ease-in-out infinite;
    will-change: opacity;
  }

  /* High-Level Obsidian Surface Boxes (Thick 2px/2.5px Orbiting Beams handled via .beam-*) */
  .sv-luminous-box {
    position: relative;
    background: linear-gradient(155deg, rgba(19, 17, 32, 0.94) 0%, rgba(5, 5, 8, 0.98) 100%);
    box-shadow:
      0 14px 36px -10px rgba(0, 0, 0, 0.9),
      0 0 32px -6px rgba(139, 92, 246, 0.16),
      0 0 36px -10px rgba(245, 158, 11, 0.14);
    transition: transform 0.22s ease, box-shadow 0.22s ease;
  }

  .sv-luminous-box::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: radial-gradient(
      280px circle at var(--mx, 50%) var(--my, 0%),
      rgba(139, 92, 246, 0.18),
      rgba(245, 158, 11, 0.12) 45%,
      transparent 75%
    );
    opacity: 0.85;
    transition: opacity 0.22s ease;
  }

  .sv-luminous-box:hover {
    transform: translateY(-2px);
    box-shadow:
      0 18px 40px -10px rgba(0, 0, 0, 0.95),
      0 0 42px -2px rgba(139, 92, 246, 0.24),
      0 0 44px -6px rgba(245, 158, 11, 0.24);
  }

  .sv-luminous-box-amber {
    position: relative;
    background: linear-gradient(155deg, rgba(19, 17, 32, 0.95) 0%, rgba(5, 5, 8, 0.98) 100%);
    box-shadow:
      0 14px 36px -10px rgba(0, 0, 0, 0.9),
      0 0 34px -4px rgba(245, 158, 11, 0.22),
      0 0 34px -8px rgba(139, 92, 246, 0.18);
    transition: transform 0.22s ease, box-shadow 0.22s ease;
  }

  .sv-luminous-box-amber::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: radial-gradient(
      290px circle at var(--mx, 50%) var(--my, 0%),
      rgba(245, 158, 11, 0.2),
      rgba(139, 92, 246, 0.12) 45%,
      transparent 75%
    );
    opacity: 0.85;
  }

  .sv-luminous-box-amber:hover {
    transform: translateY(-2px);
    box-shadow:
      0 18px 40px -10px rgba(0, 0, 0, 0.95),
      0 0 44px -2px rgba(245, 158, 11, 0.34),
      0 0 40px -6px rgba(139, 92, 246, 0.26);
  }

  /* Full Uncut Circular Mode A & Mode B Badges */
  .sv-mode-badge {
    position: relative;
    width: 66px;
    height: 66px;
    min-width: 66px;
    min-height: 66px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    overflow: visible !important;
  }

  .sv-mode-badge .orbit-ring.ring-1 {
    position: absolute;
    inset: 2px;
    border-radius: 9999px;
    border: 2px solid rgba(139, 124, 255, 0.9);
    border-top-color: #F5E6C4;
    border-bottom-color: rgba(216, 169, 91, 0.95);
    box-shadow: 0 0 14px rgba(139, 124, 255, 0.45);
    animation: svOrbitRingCW 3.4s linear infinite;
    will-change: transform;
  }

  .sv-mode-badge .orbit-ring.ring-2 {
    position: absolute;
    inset: 2px;
    border-radius: 9999px;
    border: 2px solid rgba(230, 194, 122, 0.92);
    border-left-color: #FFFFFF;
    border-right-color: rgba(139, 124, 255, 0.85);
    box-shadow: 0 0 14px rgba(216, 169, 91, 0.4);
    animation: svOrbitRingCCW 2.8s linear infinite;
    will-change: transform;
  }

  .sv-mode-badge .core-glyph {
    position: relative;
    z-index: 2;
    width: 30px;
    height: 30px;
    border-radius: 9999px;
    display: grid;
    place-items: center;
    background: radial-gradient(circle, rgba(139, 124, 255, 0.42), rgba(17, 15, 30, 0.96));
    border: 1px solid rgba(230, 194, 122, 0.85);
    color: #E6C27A;
    box-shadow: 0 0 18px rgba(216, 169, 91, 0.55);
    animation: svCoreGlyphPulse 2.2s ease-in-out infinite;
    will-change: transform, opacity;
  }

  .sv-mode-badge .orbit-node {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 5.5px;
    height: 5.5px;
    margin-top: -2.75px;
    margin-left: -2.75px;
    border-radius: 9999px;
    pointer-events: none;
    will-change: transform;
  }

  .sv-mode-badge .orbit-node.n1 {
    background: #8B7CFF;
    box-shadow: 0 0 10px #8B7CFF, 0 0 16px #8B7CFF;
    animation: svOrbitNodeA 2.4s linear infinite;
  }

  .sv-mode-badge .orbit-node.n2 {
    background: #E6C27A;
    box-shadow: 0 0 10px #D8A95B, 0 0 16px #D8A95B;
    animation: svOrbitNodeB 2.1s linear infinite;
  }

  .sv-mode-badge .orbit-node.n3 {
    width: 4.5px;
    height: 4.5px;
    margin-top: -2.25px;
    margin-left: -2.25px;
    background: #2DD4BF;
    box-shadow: 0 0 10px #2DD4BF;
    animation: svOrbitNodeC 3.1s linear infinite;
  }

  .sv-mode-badge .scanner-ring {
    position: absolute;
    inset: 2px;
    border-radius: 9999px;
    border: 1.5px solid rgba(45, 212, 191, 0.65);
    box-shadow: 0 0 16px rgba(45, 212, 191, 0.3);
    overflow: hidden;
  }

  .sv-mode-badge .scanner-ring::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 9999px;
    background: conic-gradient(
      from 0deg,
      rgba(45, 212, 191, 0.85) 0deg,
      rgba(244, 162, 140, 0.25) 70deg,
      transparent 135deg,
      transparent 360deg
    );
    animation: svRadarSweep 2s linear infinite;
    will-change: transform;
  }

  .sv-mode-badge .scanner-ring::after {
    content: '';
    position: absolute;
    inset: 6px;
    border-radius: 9999px;
    border: 1.25px dashed rgba(244, 162, 140, 0.8);
    animation: svRadarReverse 4.8s linear infinite;
    will-change: transform;
  }

  .sv-mode-badge .scanner-ring span {
    position: absolute;
    inset: 4px;
    border-radius: 9999px;
    border: 1.5px solid rgba(45, 212, 191, 0.75);
    animation: svSonarRipple 2.2s ease-out infinite;
    will-change: transform, opacity;
  }

  .sv-mode-badge .scanner-ring span:nth-child(2) {
    animation-delay: 0.73s;
  }

  .sv-mode-badge .scanner-ring span:nth-child(3) {
    animation-delay: 1.46s;
  }

  .sv-mode-badge .score-orbit {
    position: relative;
    z-index: 2;
    width: 28px;
    height: 28px;
    border-radius: 9999px;
    display: grid;
    place-items: center;
    background: radial-gradient(circle, rgba(45, 212, 191, 0.42), rgba(17, 15, 30, 0.96));
    border: 1px solid rgba(45, 212, 191, 0.85);
    box-shadow: 0 0 18px rgba(45, 212, 191, 0.55);
    animation: svCoreGlyphPulse 2s ease-in-out infinite;
    will-change: transform, opacity;
  }

  .sv-mode-badge .scan-line {
    position: absolute;
    inset: 2px;
    border-radius: 9999px;
    pointer-events: none;
    animation: svRadarSweep 2s linear infinite;
    will-change: transform;
  }

  .sv-mode-badge .scan-line::before {
    content: '';
    position: absolute;
    top: 2px;
    left: 50%;
    width: 5.5px;
    height: 5.5px;
    margin-left: -2.75px;
    border-radius: 9999px;
    background: #2DD4BF;
    box-shadow: 0 0 10px #2DD4BF, 0 0 16px #F4A28C;
  }
`;

// Simplified geographic continent regions [latMin, latMax, lonMin, lonMax, densityWeight]
const CONTINENT_REGIONS: Array<[number, number, number, number, number]> = [
  // Asia & Pakistan / South Asia / Middle East
  [23, 37, 61, 77, 1.3],   // Pakistan & Indus Region (extra bright)
  [8, 34, 70, 92, 1.0],    // South Asia
  [12, 38, 35, 62, 1.0],   // Middle East & Arabian Peninsula
  [35, 70, 55, 140, 0.9],  // Central & North Asia
  [18, 45, 95, 135, 1.0],  // East Asia
  [-8, 18, 95, 125, 0.85], // Southeast Asia
  // Europe
  [36, 62, -9, 38, 1.0],
  [56, 70, 5, 32, 0.85],
  // Africa
  [10, 35, -16, 36, 1.0],
  [-12, 12, 8, 42, 1.0],
  [-34, -12, 14, 38, 0.95],
  // North America
  [25, 65, -135, -62, 0.95],
  [10, 26, -106, -78, 0.85],
  // South America
  [-15, 10, -78, -36, 0.95],
  [-52, -15, -73, -42, 0.9],
  // Australia
  [-36, -13, 114, 152, 0.9],
];

interface GlobeDot {
  lat: number;
  lon: number;
  isPakistanHub: boolean;
  twinklePhase: number;
}

interface OrbitingUserNode {
  id: number;
  label: string;
  orbitAngle: number;
  orbitSpeed: number;
  orbitRadiusFactor: number;
  verticalFactor: number;
  isFemale: boolean;
  isGold: boolean;
  pulseEnergy: number;
}

interface LaserConnection {
  fromIdx: number;
  toIdx: number;
  progress: number;
  speed: number;
  isGold: boolean;
  arcLift: number;
}

const buildWorldDots = (): GlobeDot[] => {
  const dots: GlobeDot[] = [];
  const latStep = 4.6;
  const lonStep = 4.8;

  for (let lat = -64; lat <= 74; lat += latStep) {
    const cosLat = Math.max(0.25, Math.cos((lat * Math.PI) / 180));
    const adjustedLonStep = lonStep / cosLat;

    for (let lon = -180; lon < 180; lon += adjustedLonStep) {
      let matched = false;
      let isPakistanHub = false;

      for (let r = 0; r < CONTINENT_REGIONS.length; r++) {
        const [latMin, latMax, lonMin, lonMax] = CONTINENT_REGIONS[r];
        if (lat >= latMin && lat <= latMax && lon >= lonMin && lon <= lonMax) {
          // Organic coastline jitter using deterministic trig wave
          const coastNoise =
            Math.sin(lat * 0.23 + lon * 0.17) * 2.4 + Math.cos(lon * 0.31 - lat * 0.19) * 2.1;
          if (
            lat >= latMin + Math.max(0, coastNoise * 0.5) &&
            lat <= latMax - Math.max(0, -coastNoise * 0.5)
          ) {
            matched = true;
            if (r === 0) isPakistanHub = true;
            break;
          }
        }
      }

      if (matched) {
        dots.push({
          lat: (lat * Math.PI) / 180,
          lon: (lon * Math.PI) / 180,
          isPakistanHub,
          twinklePhase: (lat * 13 + lon * 7) * 0.05,
        });
      }
    }
  }
  return dots;
};

const createGlowSprite = (innerColor: string, midColor: string): HTMLCanvasElement => {
  const sprite = document.createElement('canvas');
  sprite.width = 32;
  sprite.height = 32;
  const sCtx = sprite.getContext('2d');
  if (sCtx) {
    const grad = sCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.42, midColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 32, 32);
  }
  return sprite;
};

const HolographicWorldNetwork: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const cyanSprite = createGlowSprite('rgba(235, 250, 255, 1)', 'rgba(45, 212, 191, 0.72)');
    const goldSprite = createGlowSprite('rgba(255, 248, 225, 1)', 'rgba(216, 169, 91, 0.78)');
    const worldDots = buildWorldDots();

    const userNodes: OrbitingUserNode[] = [
      { id: 0, label: 'SV-PK · LAHORE', orbitAngle: 0.15, orbitSpeed: 0.22, orbitRadiusFactor: 1.24, verticalFactor: -0.52, isFemale: true, isGold: false, pulseEnergy: 0.4 },
      { id: 1, label: 'SV-PK · KARACHI', orbitAngle: 0.95, orbitSpeed: 0.22, orbitRadiusFactor: 1.28, verticalFactor: 0.36, isFemale: false, isGold: true, pulseEnergy: 0.2 },
      { id: 2, label: 'SV-PK · ISLAMABAD', orbitAngle: 1.78, orbitSpeed: 0.22, orbitRadiusFactor: 1.2, verticalFactor: -0.78, isFemale: false, isGold: false, pulseEnergy: 0.6 },
      { id: 3, label: 'SV-AE · DUBAI', orbitAngle: 2.55, orbitSpeed: 0.22, orbitRadiusFactor: 1.3, verticalFactor: -0.18, isFemale: true, isGold: true, pulseEnergy: 0.1 },
      { id: 4, label: 'SV-SA · RIYADH', orbitAngle: 3.35, orbitSpeed: 0.22, orbitRadiusFactor: 1.25, verticalFactor: 0.62, isFemale: false, isGold: false, pulseEnergy: 0.3 },
      { id: 5, label: 'SV-UK · LONDON', orbitAngle: 4.12, orbitSpeed: 0.22, orbitRadiusFactor: 1.26, verticalFactor: -0.34, isFemale: true, isGold: false, pulseEnergy: 0.5 },
      { id: 6, label: 'SV-PK · MULTAN', orbitAngle: 4.92, orbitSpeed: 0.22, orbitRadiusFactor: 1.22, verticalFactor: 0.74, isFemale: true, isGold: true, pulseEnergy: 0.2 },
      { id: 7, label: 'SV-US · NEW YORK', orbitAngle: 5.68, orbitSpeed: 0.22, orbitRadiusFactor: 1.29, verticalFactor: 0.12, isFemale: false, isGold: false, pulseEnergy: 0.4 },
    ];

    const lasers: LaserConnection[] = [
      { fromIdx: 0, toIdx: 1, progress: 0.15, speed: 0.68, isGold: false, arcLift: 34 },
      { fromIdx: 2, toIdx: 3, progress: 0.52, speed: 0.62, isGold: true, arcLift: 40 },
      { fromIdx: 4, toIdx: 6, progress: 0.78, speed: 0.74, isGold: false, arcLift: 30 },
      { fromIdx: 5, toIdx: 0, progress: 0.33, speed: 0.58, isGold: true, arcLift: 38 },
    ];

    let raf = 0;
    let mx = 0;
    let my = 0;
    let width = 0;
    let height = 0;
    let isVisible = true;
    let lastTime = performance.now();
    const startTime = lastTime;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0 && (w !== width || h !== height)) {
        width = w;
        height = h;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    const move = (e: MouseEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 16;
      my = (e.clientY / window.innerHeight - 0.5) * 12;
    };

    const drawUserAvatarNode = (
      x: number,
      y: number,
      scale: number,
      alpha: number,
      node: OrbitingUserNode,
      elapsed: number
    ) => {
      const r = 19 * scale;
      const surge = node.pulseEnergy;
      const primaryColor = node.isGold ? '#E6C27A' : '#2DD4BF';
      const secondaryColor = node.isGold ? 'rgba(216, 169, 91, 0.9)' : 'rgba(139, 124, 255, 0.95)';

      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = Math.max(0.18, Math.min(1, alpha));

      // Expanding energy ripple when laser hits this user
      if (surge > 0.05) {
        ctx.save();
        ctx.strokeStyle = primaryColor;
        ctx.globalAlpha = alpha * surge * 0.75;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r * (1.15 + (1 - surge) * 0.7), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Glowing radial aura behind avatar
      const halo = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * (1.75 + surge * 0.45));
      halo.addColorStop(0, node.isGold ? 'rgba(216, 169, 91, 0.36)' : 'rgba(139, 124, 255, 0.34)');
      halo.addColorStop(0.6, 'rgba(17, 15, 30, 0.55)');
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Dark glass circular core
      ctx.fillStyle = 'rgba(12, 10, 22, 0.88)';
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Outer segmented holographic HUD ring
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = (1.5 + surge * 1.1) * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.75 * Math.PI + elapsed * 0.6, 0.65 * Math.PI + elapsed * 0.6);
      ctx.stroke();

      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 1.1 * scale;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, 0.2 * Math.PI - elapsed * 0.45, 1.1 * Math.PI - elapsed * 0.45);
      ctx.stroke();

      // Holographic Human Silhouette (Head + Shoulders inside circular clip)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.clip();

      const bodyGrad = ctx.createLinearGradient(0, -r * 0.6, 0, r * 0.9);
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(0.45, node.isGold ? '#F3D58D' : '#C4B5FD');
      bodyGrad.addColorStop(1, node.isGold ? '#B57A38' : '#2DD4BF');
      ctx.fillStyle = bodyGrad;

      // Shoulders
      ctx.beginPath();
      ctx.ellipse(0, r * 0.72, r * 0.62, r * 0.44, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.beginPath();
      ctx.arc(0, -r * 0.14, r * 0.29, 0, Math.PI * 2);
      ctx.fill();

      // Hair contour for female nodes
      if (node.isFemale) {
        ctx.beginPath();
        ctx.arc(0, -r * 0.12, r * 0.34, Math.PI * 0.88, Math.PI * 2.12);
        ctx.lineTo(r * 0.33, r * 0.24);
        ctx.lineTo(-r * 0.33, r * 0.24);
        ctx.closePath();
        ctx.fill();
      }

      // Glowing platform bar under silhouette
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-r * 0.62, r * 0.56, r * 1.24, 1.6 * scale);
      ctx.restore();

      // Radial telemetry tick + micro tag on front-facing nodes
      if (scale > 0.88 && width >= 640) {
        const dir = x >= width * 0.5 ? 1 : -1;
        ctx.strokeStyle = 'rgba(216, 169, 91, 0.48)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(dir * r * 1.2, -r * 0.35);
        ctx.lineTo(dir * (r * 1.2 + 16), -r * 0.65);
        ctx.lineTo(dir * (r * 1.2 + 58), -r * 0.65);
        ctx.stroke();

        ctx.fillStyle = node.isGold ? 'rgba(243, 213, 141, 0.88)' : 'rgba(196, 181, 253, 0.88)';
        ctx.font = '600 8.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = dir === 1 ? 'left' : 'right';
        ctx.fillText(node.label, dir * (r * 1.2 + 18), -r * 0.65 - 3);
      }

      ctx.restore();
    };

    const draw = (now: number) => {
      if (!isVisible) {
        raf = 0;
        return;
      }

      if (!width || !height) {
        resize();
        raf = requestAnimationFrame(draw);
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      const isMobile = width < 640;

      // Exact center of the Hero section (centered in open mobile stage & aligned above Mode A/B cards on desktop)
      const cx = width * (isMobile ? 0.5 : 0.31) + mx;
      const cy = isMobile
        ? Math.min(Math.max(height * 0.22, 335), 385) + my
        : height * 0.235 + my;
      const globeRadius = isMobile
        ? Math.min(width * 0.265, 106)
        : Math.min(width * 0.132, height * 0.225, 142);

      // Smooth 4.4s luminescence breathing wave
      const breath = 0.5 - 0.5 * Math.cos((elapsed / 4.4) * Math.PI * 2);

      ctx.clearRect(0, 0, width, height);

      // 1. Volumetric Atmospheric Aura Behind Center Globe
      ctx.save();
      const outerAuraRadius = globeRadius * (2.25 + breath * 0.35);
      const outerAura = ctx.createRadialGradient(cx, cy, globeRadius * 0.25, cx, cy, outerAuraRadius);
      outerAura.addColorStop(0, `rgba(139, 124, 255, ${0.22 + breath * 0.18})`);
      outerAura.addColorStop(0.42, `rgba(45, 212, 191, ${0.14 + breath * 0.12})`);
      outerAura.addColorStop(0.74, `rgba(216, 169, 91, ${0.10 + breath * 0.08})`);
      outerAura.addColorStop(1, 'transparent');
      ctx.fillStyle = outerAura;
      ctx.fillRect(cx - outerAuraRadius, cy - outerAuraRadius, outerAuraRadius * 2, outerAuraRadius * 2);

      // Outer Concentric Orbital HUD Rings Around Globe
      ctx.strokeStyle = `rgba(139, 124, 255, ${0.24 + breath * 0.16})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, globeRadius * 1.24, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(elapsed * 0.08);
      ctx.setLineDash([6, 10]);
      ctx.strokeStyle = `rgba(216, 169, 91, ${0.28 + breath * 0.18})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, globeRadius * 1.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 2. Compute 3D Positions of Orbiting User Nodes
      const projectedUsers = userNodes.map((node, idx) => {
        node.orbitAngle += node.orbitSpeed * dt;
        node.pulseEnergy = Math.max(0, node.pulseEnergy - dt * 0.85);

        const rOrbit = globeRadius * node.orbitRadiusFactor;
        const x = cx + Math.cos(node.orbitAngle) * rOrbit + (mx * 0.35 * ((idx % 3) - 1));
        const z = Math.sin(node.orbitAngle); // -1 (back) to +1 (front)
        const y =
          cy +
          node.verticalFactor * globeRadius * 0.92 +
          Math.sin(elapsed * 1.4 + idx) * 5 +
          z * 14;
        const scale = 0.72 + ((z + 1) * 0.5) * 0.42;
        const alpha = 0.34 + ((z + 1) * 0.5) * 0.66;

        return { node, idx, x, y, z, scale, alpha };
      });

      // Draw Back-Side User Nodes (z < 0, behind globe)
      for (const item of projectedUsers) {
        if (item.z < 0) {
          drawUserAvatarNode(item.x, item.y, item.scale, item.alpha, item.node, elapsed);
        }
      }

      // 3. 3D Rotating Holographic World Globe
      const globeGrad = ctx.createRadialGradient(
        cx - globeRadius * 0.28,
        cy - globeRadius * 0.28,
        globeRadius * 0.1,
        cx,
        cy,
        globeRadius
      );
      globeGrad.addColorStop(0, 'rgba(67, 56, 138, 0.55)');
      globeGrad.addColorStop(0.65, 'rgba(17, 15, 30, 0.78)');
      globeGrad.addColorStop(0.92, 'rgba(139, 124, 255, 0.38)');
      globeGrad.addColorStop(1, 'rgba(45, 212, 191, 0.65)');

      ctx.fillStyle = globeGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle Latitude & Longitude Grid Lines on Sphere
      const rotY = elapsed * 0.32 + mx * 0.015;
      const tiltX = -0.22 + my * 0.01;
      const cosTilt = Math.cos(tiltX);
      const sinTilt = Math.sin(tiltX);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = 'rgba(139, 124, 255, 0.16)';
      ctx.lineWidth = 0.8;
      for (let latDeg = -60; latDeg <= 60; latDeg += 30) {
        const latRad = (latDeg * Math.PI) / 180;
        const y0 = Math.sin(latRad) * globeRadius;
        const rLat = Math.cos(latRad) * globeRadius;
        ctx.beginPath();
        ctx.ellipse(cx, cy + y0 * cosTilt, rLat, Math.abs(rLat * sinTilt) + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Render 3D Projected Dotted Continents
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < worldDots.length; i++) {
        const dot = worldDots[i];
        const lon = dot.lon + rotY;
        const cosLat = Math.cos(dot.lat);

        const x3 = globeRadius * cosLat * Math.sin(lon);
        const y3 = globeRadius * Math.sin(dot.lat);
        const z3 = globeRadius * cosLat * Math.cos(lon);

        // Apply axial tilt
        const yTilted = y3 * cosTilt - z3 * sinTilt;
        const zTilted = y3 * sinTilt + z3 * cosTilt;

        const px = cx + x3;
        const py = cy - yTilted;

        if (zTilted > 0) {
          const depthRatio = zTilted / globeRadius;
          const twinkle = 0.78 + 0.22 * Math.sin(elapsed * 3.5 + dot.twinklePhase);
          const dotAlpha = (0.32 + depthRatio * 0.68) * twinkle * (0.82 + breath * 0.28);

          if (dot.isPakistanHub) {
            // Extra luminous Pakistan / South Asia hub dots in Champagne Gold
            ctx.fillStyle = `rgba(243, 213, 141, ${Math.min(1, dotAlpha * 1.15)})`;
            ctx.beginPath();
            ctx.arc(px, py, 1.95, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = `rgba(196, 181, 253, ${dotAlpha})`;
            ctx.beginPath();
            ctx.arc(px, py, 1.35 + depthRatio * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = 'rgba(139, 124, 255, 0.08)';
          ctx.fillRect(px, py, 1.2, 1.2);
        }
      }
      ctx.restore();

      // Crisp Glowing Rim Outline Around Globe
      ctx.strokeStyle = `rgba(45, 212, 191, ${0.52 + breath * 0.32})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
      ctx.stroke();

      // 4. Live Curved Laser Beams Connecting Users to Each Other & Globe
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let l = 0; l < lasers.length; l++) {
        const beam = lasers[l];
        beam.progress += beam.speed * dt;

        if (beam.progress >= 1) {
          projectedUsers[beam.toIdx].node.pulseEnergy = 1;
          beam.progress = 0;
          beam.fromIdx = beam.toIdx;
          beam.toIdx = (beam.toIdx + 2 + (l % 3)) % projectedUsers.length;
          beam.isGold = !beam.isGold;
        }

        const pA = projectedUsers[beam.fromIdx];
        const pB = projectedUsers[beam.toIdx];
        const midX = (pA.x + pB.x) * 0.5 + (cx - (pA.x + pB.x) * 0.5) * 0.35;
        const midY = (pA.y + pB.y) * 0.5 - beam.arcLift;

        ctx.strokeStyle = beam.isGold
          ? `rgba(216, 169, 91, ${0.30 + breath * 0.24})`
          : `rgba(45, 212, 191, ${0.30 + breath * 0.24})`;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(midX, midY, pB.x, pB.y);
        ctx.stroke();

        const t = beam.progress;
        const inv = 1 - t;
        const lx = inv * inv * pA.x + 2 * inv * t * midX + t * t * pB.x;
        const ly = inv * inv * pA.y + 2 * inv * t * midY + t * t * pB.y;

        ctx.globalAlpha = 0.95;
        ctx.drawImage(beam.isGold ? goldSprite : cyanSprite, lx - 10, ly - 10, 20, 20);
      }
      ctx.restore();

      // 5. Draw Front-Facing User Nodes (z >= 0, in front of globe)
      for (const item of projectedUsers) {
        if (item.z >= 0) {
          drawUserAvatarNode(item.x, item.y, item.scale, item.alpha, item.node, elapsed);
        }
      }

      ctx.restore();
      raf = requestAnimationFrame(draw);
    };

    resize();
    raf = requestAnimationFrame(draw);

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible && !isVisible) {
          isVisible = true;
          lastTime = performance.now();
          if (!raf) raf = requestAnimationFrame(draw);
        } else if (!visible) {
          isVisible = false;
        }
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(canvas);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', move, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', move);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
};

interface HeroLandingProps {
  language: Language;
  selectedMode: CounselorMode;
  consultationFeePkr: number;
  onSelectMode: (mode: CounselorMode) => void;
  onStartCheckup: (mode?: CounselorMode) => void;
  onOpenSupport?: () => void;
}

export const HeroLanding: React.FC<HeroLandingProps> = ({
  language,
  selectedMode,
  consultationFeePkr,
  onSelectMode,
  onStartCheckup,
  onOpenSupport,
}) => {
  const copy = UI_COPY[language];
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;

    video.defaultMuted = true;
    video.muted = true;
    video.volume = 0;
    video.play().catch(() => {});
  }, []);

  const handleModePick = (mode: CounselorMode) => {
    onSelectMode(mode);
    void telemetryStore.recordModeSelected(mode, language);
  };

  const handleSpotlightMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div className="relative overflow-x-hidden">
      <style>{HERO_ANIMATION_STYLES}</style>

      {/* High-Brightness GPU Radial Orbs */}
      <div
        aria-hidden="true"
        className="sv-hero-orb-amber pointer-events-none absolute -top-36 left-1/4 h-[560px] w-[560px] -translate-x-1/2 rounded-full"
      />
      <div
        aria-hidden="true"
        className="sv-hero-orb-cyan pointer-events-none absolute top-10 right-0 h-[500px] w-[500px] rounded-full"
      />
      <div
        aria-hidden="true"
        className="sv-hero-grid-breath pointer-events-none absolute inset-x-0 top-0 h-[620px]"
      />

      {/* HERO SECTION WITH CENTERED 3D HOLOGRAPHIC WORLD & CONNECTED USERS NETWORK */}
      <section className="hero-volumetric-aura relative mx-auto max-w-7xl px-4 pt-6 pb-8 sm:px-6 sm:pt-10 sm:pb-10 lg:pt-14 lg:pb-12">
        <HolographicWorldNetwork />
        <div className="relative z-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Hero Copy */}
          <div className="flex flex-col justify-center lg:col-span-7">
            {/* Stage 1 (Mobile First Fold): Kicker + 2-Line Headline + 3-Line Subheadline + Open Space for 3D World */}
            <div className="flex min-h-[78svh] flex-col justify-start pt-2 pb-4 sm:min-h-0 sm:block sm:pt-0 sm:pb-0">
              <p className="mb-2.5 sm:mb-3 inline-flex items-center gap-2 text-[11px] sm:text-sm font-extrabold tracking-wide drop-shadow-[0_2px_10px_rgba(5,5,8,0.95)]">
                <img
                  src="/smart-vision-logo.png"
                  alt="Smart Vision AI"
                  className="w-6 h-6 shrink-0 rounded-full object-cover border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.35)]"
                />
                <span className="text-grad-gold">{copy.hero.kicker}</span>
              </p>

              <h1
                className="font-display text-balance text-[26px] sm:text-4xl lg:text-5xl font-extrabold leading-[1.15] tracking-[-0.03em] text-[#F8FAFC]"
                style={{
                  filter:
                    'drop-shadow(0 3px 14px rgba(5, 5, 8, 0.96)) drop-shadow(0 0 28px rgba(139, 92, 246, 0.28))',
                }}
              >
                <span>Discover Yourself, Choose the Right Career Path, Save Your Time — </span>
                <span className="text-grad-prism">
                  Just 99 for Lifetime Value.
                </span>
              </h1>

              <p className="mt-5 sm:mt-4 max-w-xl text-xs sm:text-base lg:text-lg leading-relaxed text-[#CBD5E1] drop-shadow-[0_2px_14px_rgba(5,5,8,0.98)]">
                Take a 2-minute diagnostic with Fatima Zara AI to uncover your true strengths, avoid costly career mistakes, and get a personalized skill &amp; earning roadmap built for your Mobile or Laptop.
              </p>

              {/* Mobile-Only Subtle Scroll Cue Below the 3D World Network */}
              <div className="mt-auto flex justify-center pt-4 sm:hidden">
                <span className="beam-gold-black beam-fast no-border-anim inline-flex items-center gap-1.5 rounded-full bg-[#0C0B14]/90 px-3.5 py-1.5 text-[11px] font-semibold text-[#FEF3C7] backdrop-blur-md">
                  <span>
                    {language === 'roman'
                      ? 'Neeche Career ya Idea select karein'
                      : 'Swipe up to choose Career or Idea'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#FDE047] animate-bounce" />
                </span>
              </div>
            </div>

            {/* Stage 2 (Below First Fold on Mobile, Normal Flow on Desktop): Mode A & Mode B Cards */}
            <div className="mt-3 sm:mt-24 lg:mt-24 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleModePick('career')}
                onMouseMove={handleSpotlightMove}
                className={`spotlight-card spotlight-amber beam-violet-gold beam-fast min-h-[44px] group flex flex-col justify-between rounded-2xl p-3.5 sm:p-4 text-left backdrop-blur-md ${
                  selectedMode === 'career'
                    ? 'is-selected bg-gradient-to-br from-[#8B5CF6]/22 via-[#0C0B14]/94 to-[#050508]/98 shadow-[0_0_34px_rgba(139,92,246,0.28),0_0_24px_rgba(245,158,11,0.24)]'
                    : 'bg-[#0C0B14]/92 hover:-translate-y-0.5 shadow-[0_0_24px_rgba(139,92,246,0.14)]'
                }`}
              >
                <div className="relative z-10 flex w-full items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold text-grad-violet">
                        <Briefcase className="h-3.5 w-3.5 text-[#8B5CF6]" />
                        <span>MODE A · CAREER</span>
                      </span>
                      {selectedMode === 'career' && (
                        <span className="h-2 w-2 rounded-full bg-[#FDE047] shadow-[0_0_10px_#F59E0B]" />
                      )}
                    </div>
                    <p className="mt-2 font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                      {language === 'roman'
                        ? 'Mujhe Career / Skill Chahiye'
                        : 'Find My Best Skill & Roadmap'}
                    </p>
                  </div>
                  {/* Uncut Continuously Rotating 3D Orbital Badge */}
                  <div className="sv-mode-badge" aria-hidden="true">
                    <div className="orbit-ring ring-1" />
                    <div className="orbit-ring ring-2" />
                    <div className="core-glyph">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                    <span className="orbit-node n1" />
                    <span className="orbit-node n2" />
                    <span className="orbit-node n3" />
                  </div>
                </div>
                <p className="relative z-10 mt-2 text-xs text-[#CBD5E1]">
                  {language === 'roman'
                    ? 'Education & Device ke mutabiq 6-month salary & skill roadmap.'
                    : 'Tailored 6-month earning & skill diagnostic roadmap.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModePick('idea')}
                onMouseMove={handleSpotlightMove}
                className={`spotlight-card beam-jade-gold beam-med beam-rev min-h-[44px] group flex flex-col justify-between rounded-2xl p-3.5 sm:p-4 text-left backdrop-blur-md ${
                  selectedMode === 'idea'
                    ? 'is-selected bg-gradient-to-br from-[#10B981]/20 via-[#0C0B14]/94 to-[#050508]/98 shadow-[0_0_34px_rgba(16,185,129,0.28)]'
                    : 'bg-[#0C0B14]/92 hover:-translate-y-0.5 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                }`}
              >
                <div className="relative z-10 flex w-full items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-extrabold text-grad-jade">
                        <Lightbulb className="h-3.5 w-3.5 text-[#10B981]" />
                        <span>MODE B · IDEA</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#FDA4AF]">
                        <Lock className="h-3 w-3 text-[#F43F5E]" />
                        100% Private
                      </span>
                    </div>
                    <p className="mt-2 font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                      {language === 'roman'
                        ? 'Mere Paas Ek Idea Hai — Check Karein'
                        : 'Validate My Business / App Idea'}
                    </p>
                  </div>
                  {/* Uncut Continuously Rotating 360° Radar Scanner & Sonar Badge */}
                  <div className="sv-mode-badge" aria-hidden="true">
                    <div className="scanner-ring">
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="score-orbit">
                      <span className="font-mono text-xs font-extrabold text-[#6EE7B7]">?</span>
                    </div>
                    <span className="scan-line" />
                  </div>
                </div>
                <p className="relative z-10 mt-2 text-xs text-[#CBD5E1]">
                  {language === 'roman'
                    ? 'Viability Score, Lean Pivot, 7-Day Test & Day-1 Action Kit.'
                    : 'Viability Score, Lean MVP Pivot, 7-Day Test & Action Kit.'}
                </p>
              </button>
            </div>

            <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onStartCheckup(selectedMode)}
                className="amber-cta no-border-anim min-h-[48px] inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-5 py-3.5 sm:px-6 sm:py-4 text-sm sm:text-base font-extrabold text-[#050508] text-center"
              >
                <span>
                  {selectedMode === 'idea'
                    ? language === 'roman'
                      ? 'Fatima Zara Se Idea Check Karwayein →'
                      : 'Validate My Idea Free with Fatima Zara →'
                    : copy.hero.primaryCta}
                </span>
              </button>
            </div>

            {/* Clean Unboxed Trust Bar */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.1] pt-4 text-xs sm:text-sm text-[#E2E8F0] drop-shadow-[0_2px_8px_rgba(5,5,8,0.9)]">
              {copy.hero.trustItems.map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                  <span>{item.replace(/\b(499|99)\b/, String(consultationFeePkr))}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right Hero Living Hologram Video Portal */}
          <div className="lg:col-span-5 flex">
            <div className="sv-luminous-box beam-prism-8 beam-thick beam-slow relative w-full overflow-hidden rounded-2xl p-2 flex flex-col">
              <div className="relative flex-1 min-h-[340px] sm:min-h-[400px] lg:min-h-[420px] overflow-hidden rounded-xl bg-[#050508] select-none">
                <video
                  ref={heroVideoRef}
                  src="/video/fatima-world.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  draggable={false}
                  disablePictureInPicture
                  controlsList="nodownload noplaybackrate noremoteplayback"
                  onContextMenu={(e) => e.preventDefault()}
                  onVolumeChange={(e) => {
                    e.currentTarget.muted = true;
                    e.currentTarget.volume = 0;
                  }}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center scale-100"
                />

                {/* Subtle Inner Holographic Edge Vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_45px_rgba(5,5,8,0.88)] ring-1 ring-inset ring-[#8B5CF6]/30"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VALUE BENTO GRID (4 CARDS WITH STAGGERED THICK ORBITING BEAMS) */}
      <section className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:py-9">
        <div
          aria-hidden="true"
          className="sv-section-backlight-dual pointer-events-none absolute -inset-x-6 inset-y-0 rounded-3xl"
        />

        <div className="relative z-10 mb-5 sm:mb-6 max-w-2xl">
          <p className="font-mono text-[11px] font-extrabold uppercase tracking-[0.18em] text-grad-gold">
            Diagnostic Architecture
          </p>
          <h2 className="mt-1 font-display text-balance text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
            {copy.bento.sectionTitle}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[#CBD5E1]">
            {copy.bento.sectionSubtitle}
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {copy.bento.cards.map((card, idx) => {
            const icons = [Award, Smartphone, TrendingUp, GraduationCap];
            const Icon = icons[idx % icons.length];
            const iconColors = ['text-[#FDE047]', 'text-[#C4B5FD]', 'text-[#6EE7B7]', 'text-[#FDA4AF]'];
            const beamClasses = [
              'beam-gold-black beam-fast',
              'beam-violet-gold beam-med beam-rev',
              'beam-jade-gold beam-slow',
              'beam-rose-gold beam-xslow beam-rev',
            ];
            const metricGradClasses = [
              'text-grad-gold',
              'text-grad-violet',
              'text-grad-jade',
              'text-grad-rose',
            ];
            return (
              <div
                key={card.metric}
                onMouseMove={handleSpotlightMove}
                className={`sv-luminous-box ${beamClasses[idx % beamClasses.length]} flex flex-col justify-between rounded-2xl p-4 sm:p-5`}
              >
                <div className="relative z-10">
                  <div className="mb-3.5 flex items-center justify-between">
                    <span className={`font-mono text-xs font-extrabold ${metricGradClasses[idx % metricGradClasses.length]}`}>
                      {card.metric}
                    </span>
                    <Icon className={`h-5 w-5 ${iconColors[idx % iconColors.length]}`} />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F8FAFC] leading-snug">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    {card.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS 3-STEP TIMELINE */}
      <section
        id="how-it-works"
        className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:py-9"
      >
        <div
          aria-hidden="true"
          className="sv-section-backlight-cyan pointer-events-none absolute -inset-x-6 inset-y-0 rounded-3xl"
        />

        <div className="relative z-10 mb-5 sm:mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-extrabold uppercase tracking-[0.18em] text-grad-violet">
              3-Phase Execution Protocol
            </p>
            <h2 className="mt-1 font-display text-balance text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
              {copy.howItWorks.sectionTitle}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#CBD5E1]">
              {copy.howItWorks.sectionSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartCheckup(selectedMode)}
            className="btn-prestige no-border-anim min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap shrink-0"
          >
            <span>{copy.nav.startCta}</span>
            <ArrowRight className="h-4 w-4 text-[#FDE047]" />
          </button>
        </div>

        <div className="relative z-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {copy.howItWorks.steps.map((step, sIdx) => {
            const stepGradColors = ['text-grad-violet', 'text-grad-gold', 'text-grad-jade'];
            const stepBeams = [
              'beam-violet-gold beam-fast',
              'beam-gold-black beam-med beam-rev',
              'beam-jade-gold beam-slow',
            ];
            return (
              <div
                key={step.step}
                onMouseMove={handleSpotlightMove}
                className={`sv-luminous-box ${stepBeams[sIdx % stepBeams.length]} rounded-2xl p-4 sm:p-5`}
              >
                <div className="relative z-10">
                  <div className={`font-mono text-sm font-extrabold ${stepGradColors[sIdx % stepGradColors.length]}`}>
                    Step {step.step}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#F8FAFC]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* VERIFIED STUDENT & CHECKUP REVIEWS (ADMIN-MANAGED) */}
      <VerifiedReviewsSection language={language} />

      {/* MOBILE MODE HIGHLIGHT STRIP (WITH THICK 2.5px JADE-GOLD BEAM) */}
      <section className="relative mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
        <div
          aria-hidden="true"
          className="sv-section-backlight-dual pointer-events-none absolute -inset-x-6 inset-y-0 rounded-3xl"
        />

        <div
          onMouseMove={handleSpotlightMove}
          className="sv-luminous-box beam-jade-gold beam-thick beam-med relative z-10 overflow-hidden rounded-2xl p-4 sm:p-6"
        >
          <div className="relative z-10 grid grid-cols-1 items-center gap-5 sm:gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="beam-violet-gold beam-slow overflow-hidden rounded-xl bg-[#050508]">
                <img
                  src={ASSET_PATHS.mobilePreview}
                  alt="Mobile-Only Career Track Smartphone Preview"
                  referrerPolicy="no-referrer"
                  className="h-52 w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7">
              <p className="text-xs font-extrabold uppercase tracking-wider text-grad-jade">
                {language === 'roman' ? 'Mobile-First Routing Engine' : 'Mobile-First Routing Engine'}
              </p>
              <h3 className="mt-1.5 font-display text-xl sm:text-3xl font-extrabold text-[#F8FAFC]">
                {language === 'roman'
                  ? 'Laptop Nahi Hai? Sirf Mobile Se PKR 35k–60k/Month Start Karein'
                  : 'No Laptop Yet? Start Earning PKR 35k–60k/Month From Your Smartphone'}
              </h3>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#CBD5E1]">
                {language === 'roman'
                  ? 'Interview ke Question 4 mein agar aap "Sirf Mobile Hai" batate hain toh Fatima Zara aapke liye mobile-compatible skills (Short-Form Video, Canva Brand Design, Social Commerce) select karti hai — taake aap apni pehli kamai se laptop khareed sakein.'
                  : 'When you select "Sirf Mobile Hai" in Question 4, Fatima Zara automatically isolates smartphone-executable skills like Short-Form Content, Canva Brand Kits, and Social Commerce so your first earnings fund your laptop.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onStartCheckup('career')}
                  className="amber-cta no-border-anim min-h-[44px] w-full sm:w-auto rounded-xl px-5 py-3 text-sm font-extrabold text-[#050508]"
                >
                  <span>{copy.hero.primaryCta}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION (ALL 4 BOXES WITH THICK ORBITING BEAMS) */}
      <section className="relative mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:py-12">
        <div
          aria-hidden="true"
          className="sv-section-backlight-cyan pointer-events-none absolute -inset-x-6 inset-y-0 rounded-3xl"
        />

        <p className="relative z-10 text-center font-mono text-[11px] font-extrabold uppercase tracking-[0.18em] text-grad-rose">
          Direct Answers
        </p>
        <h2 className="relative z-10 mt-1 font-display text-center text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F8FAFC]">
          {copy.faq.sectionTitle}
        </h2>

        <div className="relative z-10 mt-5 sm:mt-6 space-y-3">
          {copy.faq.items.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            const faqBeam =
              idx % 2 === 0
                ? 'beam-gold-black beam-med'
                : 'beam-violet-gold beam-slow beam-rev';
            return (
              <div
                key={item.question}
                onMouseMove={handleSpotlightMove}
                className={`sv-luminous-box ${faqBeam} overflow-hidden rounded-2xl`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="relative z-10 flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#FDE047] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="relative z-10 border-t border-white/[0.08] px-5 py-3.5 text-sm leading-relaxed text-[#CBD5E1]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="relative z-10 mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => onOpenSupport?.()}
            className="btn-prestige no-border-anim inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-bold text-[#F8FAFC]"
          >
            <LifeBuoy className="h-4 w-4 text-[#38BDF8]" />
            <span>Help &amp; Support</span>
          </button>
        </div>
      </section>
    </div>
  );
};