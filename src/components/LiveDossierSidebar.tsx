import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Lock, Sparkles, Zap } from 'lucide-react';
import {
  CounselorMode,
  IdeaAnswers,
  Language,
  SelectedDealContext,
  StudentAnswers,
} from '../types/career';
import {
  SMART_LEARNING_DEALS,
  UI_COPY,
} from '../data/careerData';
import {
  CAREER_SUBMITS,
  getCareerSubmitProgress,
  getCompletedCareerSubmitsCount,
} from '../data/careerAssessment27';
import { IDEA_QUESTIONS } from '../data/ideaData';

interface LiveDossierSidebarProps {
  language: Language;
  counselorMode: CounselorMode;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
  isPaid: boolean;
  currentQuestionIndex?: number;
  activeMilestoneSegment?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | null;
  paywallTriggerAfterQuestion: number;
  consultationFeePkr: number;
  selectedDealContext?: SelectedDealContext | null;
  onTriggerPaywall: () => void;
}

// Career mode now uses the 7-Submit / 27-Question matrix from careerAssessment27.ts.

// ---------------------------------------------------------------------------
// IDEA CHECK: modular 5-Submit "Venture War-Room" configuration.
// `questionIndexes` points into IDEA_QUESTIONS, so each Submit's full question
// set can be swapped / extended later without touching any UI code.
// ---------------------------------------------------------------------------
export interface IdeaSubmitConfig {
  id: string;
  submitCode: string;
  title: string;
  subtitle: string;
  questionIndexes: number[];
}

export const IDEA_SUBMITS: IdeaSubmitConfig[] = [
  {
    id: 'idea-submit-01',
    submitCode: 'Submit 01',
    title: 'Founder DNA & Grit',
    subtitle: 'Aap khud is karobar ke liye kitne tayyar hain?',
    questionIndexes: [0, 1, 2, 3, 4, 5],
  },
  {
    id: 'idea-submit-02',
    submitCode: 'Submit 02',
    title: 'Idea & Market Reality',
    subtitle: 'Kya yeh idea sirf khayal hai ya asli zaroorat?',
    questionIndexes: [6, 7, 8, 9],
  },
  {
    id: 'idea-submit-03',
    submitCode: 'Submit 03',
    title: 'Market & Competitor Radar',
    subtitle: 'Customer kaun hai aur muqabla kaisa hai?',
    questionIndexes: [10, 11, 12, 13],
  },
  {
    id: 'idea-submit-04',
    submitCode: 'Submit 04',
    title: 'Capital & Control Room',
    subtitle: 'Budget, tools, team aur profit ka hisab',
    questionIndexes: [14, 15, 16, 17],
  },
  {
    id: 'idea-submit-05',
    submitCode: 'Submit 05',
    title: 'Launch & Survival War-Room',
    subtitle: 'Pehle 30 din ka action plan aur risk shield',
    questionIndexes: [18, 19, 20, 21, 22, 23, 24],
  },
];

/** Duration of the Venture Radar milestone celebration after each Idea Submit. */
export const IDEA_RADAR_DURATION_MS = 4000;

type ParticleKind =
  | 'zari'
  | 'petal'
  | 'spark'
  | 'ring'
  | 'firefly'
  | 'diamond'
  | 'star';

interface CelebrationParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  rot: number;
  vRot: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  secondaryColor?: string;
}

export const LiveDossierSidebar: React.FC<LiveDossierSidebarProps> = ({
  language,
  counselorMode,
  answers,
  ideaAnswers,
  isPaid,
  currentQuestionIndex = 0,
  activeMilestoneSegment = null,
  paywallTriggerAfterQuestion,
  consultationFeePkr,
  selectedDealContext,
  onTriggerPaywall,
}) => {
  const copy = UI_COPY[language].chat;
  const isIdea = counselorMode === 'idea';
  const matchedDeal =
    !isIdea && selectedDealContext
      ? SMART_LEARNING_DEALS.find((d) => d.id === selectedDealContext.dealId)
      : undefined;
  const dealCodeLabel = matchedDeal
    ? `Deal ${matchedDeal.dealNumber}`
    : selectedDealContext?.dealId
    ? selectedDealContext.dealId.replace('deal-', 'Deal ')
    : '';

  const careerSubmitStats = CAREER_SUBMITS.map((s) =>
    getCareerSubmitProgress(answers, s.submitNumber, language)
  );
  const careerActiveSubmitIdx = careerSubmitStats.findIndex((st) => !st.complete);

  const ideaSubmitStats = IDEA_SUBMITS.map((s) => {
    const qs = s.questionIndexes
      .map((i) => IDEA_QUESTIONS[i])
      .filter((q): q is (typeof IDEA_QUESTIONS)[number] => Boolean(q));
    const total = qs.length;
    const answered = qs.filter((q) => Boolean(ideaAnswers[q.id])).length;
    return { total, answered, complete: total > 0 && answered >= total };
  });
  const ideaActiveSubmitIdx = ideaSubmitStats.findIndex((s) => !s.complete);

  const fields = isIdea
    ? IDEA_SUBMITS.map((s, idx) => ({
        id: s.id,
        number: idx + 1,
        label: s.title,
        subtitle: s.subtitle as string | undefined,
        submitCode: s.submitCode as string | undefined,
        questionRange: '' as string,
        value: ideaSubmitStats[idx].complete ? 'Completed' : '',
      }))
    : CAREER_SUBMITS.map((s, idx) => ({
        id: `career-submit-0${s.submitNumber}`,
        number: s.submitNumber,
        label: s.title[language],
        subtitle: s.subtitle[language],
        submitCode: s.submitCode,
        questionRange: s.questionRange,
        value: careerSubmitStats[idx]?.complete
          ? careerSubmitStats[idx]?.summaryTrait || 'Completed'
          : '',
      }));

  const answeredCount =
    !isIdea && isPaid
      ? getCompletedCareerSubmitsCount(answers)
      : isIdea
      ? fields.filter((f) => Boolean(f.value)).length
      : 0;
  const progressPercent =
    fields.length > 0 ? Math.round((answeredCount / fields.length) * 100) : 0;
  const progressRatio = fields.length > 0 ? answeredCount / fields.length : 0;

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<CelebrationParticle[]>([]);
  const auroraModeRef = useRef<{ active: boolean; elapsed: number; duration: number }>({
    active: false,
    elapsed: 0,
    duration: 2.6,
  });
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  const prevModeRef = useRef<CounselorMode>(counselorMode);
  const prevAnsweredRef = useRef<number>(answeredCount);

  const [celebrationStep, setCelebrationStep] = useState<number | null>(null);
  const [ideaRadar, setIdeaRadar] = useState<{ step: number; fill: number } | null>(
    null
  );
  const [highlightedNumber, setHighlightedNumber] = useState<number | null>(null);

  // Sync canvas resolution cleanly with sidebar dimensions
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const startAnimationLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    lastFrameTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastFrameTimeRef.current) / 1000, 0.05);
      lastFrameTimeRef.current = now;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        rafRef.current = null;
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      const width = container.clientWidth;
      const height = container.clientHeight;
      ctx.clearRect(0, 0, width, height);

      // Optional Aurora Ribbon Wave (Step 7 & Step 10)
      if (auroraModeRef.current.active) {
        auroraModeRef.current.elapsed += dt;
        const progress = auroraModeRef.current.elapsed / auroraModeRef.current.duration;
        if (progress >= 1) {
          auroraModeRef.current.active = false;
        } else {
          const envelope = Math.sin(progress * Math.PI);
          const waveColors = isIdea
            ? ['rgba(129, 140, 248, 0.24)', 'rgba(0, 245, 212, 0.22)', 'rgba(255, 184, 0, 0.16)']
            : ['rgba(0, 245, 212, 0.24)', 'rgba(255, 149, 0, 0.22)', 'rgba(129, 140, 248, 0.18)'];

          waveColors.forEach((col, idx) => {
            ctx.save();
            ctx.globalAlpha = envelope * 0.85;
            const baseY = height * (0.28 + idx * 0.22);
            const grad = ctx.createLinearGradient(0, baseY - 35, width, baseY + 35);
            grad.addColorStop(0, 'transparent');
            grad.addColorStop(0.5, col);
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;

            ctx.beginPath();
            ctx.moveTo(0, baseY);
            for (let x = 0; x <= width; x += 16) {
              const y =
                baseY +
                Math.sin(x * 0.018 + auroraModeRef.current.elapsed * (3.2 + idx * 0.6) + idx) * 24;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(width, baseY + 42);
            for (let x = width; x >= 0; x -= 16) {
              const y =
                baseY +
                42 +
                Math.sin(x * 0.018 + auroraModeRef.current.elapsed * (3.2 + idx * 0.6) + idx) * 24;
              ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          });
        }
      }

      // Update & draw particles
      const alive: CelebrationParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;

        const lifeRatio = p.life / p.maxLife;
        const fade =
          lifeRatio < 0.15
            ? lifeRatio / 0.15
            : lifeRatio > 0.72
            ? Math.max(0, (1 - lifeRatio) / 0.28)
            : 1;

        if (p.kind === 'ring') {
          p.size += p.vx * dt * 60;
          ctx.save();
          ctx.globalAlpha = fade * p.alpha;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = Math.max(1, 3 * (1 - lifeRatio));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          alive.push(p);
          continue;
        }

        p.vx *= Math.pow(p.drag, dt * 60);
        p.vy = p.vy * Math.pow(p.drag, dt * 60) + p.gravity * dt * 60;
        const sway =
          p.swayAmp > 0
            ? Math.sin(p.life * p.swayFreq + p.phase) * p.swayAmp * dt * 60
            : 0;

        p.x += (p.vx + sway) * dt * 60;
        p.y += p.vy * dt * 60;
        p.rot += p.vRot * dt * 60;

        ctx.save();
        ctx.globalAlpha = fade * p.alpha;

        if (p.kind === 'zari') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const shimmer = 0.35 + 0.65 * Math.abs(Math.cos(p.rot * 1.7));
          ctx.scale(1, shimmer);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.9, -p.size * 0.35, p.size * 1.8, p.size * 0.7);
          if (p.secondaryColor) {
            ctx.fillStyle = p.secondaryColor;
            ctx.fillRect(-p.size * 0.45, -p.size * 0.18, p.size * 0.9, p.size * 0.36);
          }
        } else if (p.kind === 'petal') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const tilt = 0.45 + 0.55 * Math.abs(Math.sin(p.rot * 1.3 + p.phase));
          ctx.scale(1, tilt);
          const grad = ctx.createRadialGradient(0, -p.size * 0.2, 1, 0, 0, p.size * 1.2);
          grad.addColorStop(0, p.secondaryColor || '#C7D2FE');
          grad.addColorStop(0.55, p.color);
          grad.addColorStop(1, p.color);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.bezierCurveTo(p.size * 0.95, -p.size * 0.55, p.size * 0.85, p.size * 0.65, 0, p.size);
          ctx.bezierCurveTo(
            -p.size * 0.85,
            p.size * 0.65,
            -p.size * 0.95,
            -p.size * 0.55,
            0,
            -p.size
          );
          ctx.fill();
        } else if (p.kind === 'firefly') {
          const pulse = 0.6 + 0.4 * Math.sin(p.life * 8 + p.phase);
          const r = p.size * (2.6 + pulse);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.3, p.color);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'diamond') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const twinkle = 0.4 + 0.8 * Math.abs(Math.sin(p.life * 7 + p.phase));
          const s = p.size * twinkle;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.5);
          ctx.lineTo(s * 0.42, -s * 0.42);
          ctx.lineTo(s * 1.5, 0);
          ctx.lineTo(s * 0.42, s * 0.42);
          ctx.lineTo(0, s * 1.5);
          ctx.lineTo(-s * 0.42, s * 0.42);
          ctx.lineTo(-s * 1.5, 0);
          ctx.lineTo(-s * 0.42, -s * 0.42);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'star') {
          const tailX = p.x - p.vx * 6;
          const tailY = p.y - p.vy * 6;
          const grad = ctx.createLinearGradient(p.x, p.y, tailX, tailY);
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.35, p.color);
          grad.addColorStop(1, 'transparent');
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // 'spark'
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        alive.push(p);
      }

      particlesRef.current = alive;

      if (alive.length > 0 || auroraModeRef.current.active) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [isIdea]);

  const triggerStepCelebration = useCallback(
    (stepNumber: number) => {
      const container = containerRef.current;
      if (!container) return;

      const W = container.clientWidth || 340;
      const H = container.clientHeight || 540;
      const list = particlesRef.current;

      const goldPalette = ['#FFD700', '#FFB703', '#FF9500', '#C7D2FE'];
      const petalPalette = [
        { main: '#F43F5E', tip: '#FECDD3' }, // Crimson Rose
        { main: '#E11D48', tip: '#FDA4AF' }, // Deep Rose
        { main: '#FF9500', tip: '#C7D2FE' }, // Marigold Saffron
        { main: '#818CF8', tip: '#C7D2FE' }, // Golden Marigold
      ];

      const spawnZariFountain = (count: number, originY = H * 0.86) => {
        for (let i = 0; i < count; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.95;
          const speed = 4.2 + Math.random() * 4.5;
          list.push({
            kind: 'zari',
            x: W * 0.5 + (Math.random() - 0.5) * 50,
            y: originY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            gravity: 0.12,
            drag: 0.985,
            size: 4 + Math.random() * 4,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.25,
            swayAmp: 0.25,
            swayFreq: 4,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.95,
            life: 0,
            maxLife: 1.9 + Math.random() * 0.8,
            color: goldPalette[i % goldPalette.length],
            secondaryColor: '#FFFFFF',
          });
        }
      };

      const spawnFlowerPetals = (count: number) => {
        for (let i = 0; i < count; i++) {
          const tone = petalPalette[i % petalPalette.length];
          list.push({
            kind: 'petal',
            x: 16 + Math.random() * (W - 32),
            y: -15 - Math.random() * 60,
            vx: (Math.random() - 0.5) * 0.9,
            vy: 1.3 + Math.random() * 1.8,
            gravity: 0.015,
            drag: 0.995,
            size: 5.5 + Math.random() * 4.5,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.09,
            swayAmp: 0.9 + Math.random() * 0.9,
            swayFreq: 2.4 + Math.random() * 1.8,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.92,
            life: 0,
            maxLife: 2.3 + Math.random() * 0.9,
            color: tone.main,
            secondaryColor: tone.tip,
          });
        }
      };

      const spawnZariRain = (count: number) => {
        for (let i = 0; i < count; i++) {
          list.push({
            kind: 'zari',
            x: 12 + Math.random() * (W - 24),
            y: -10 - Math.random() * 50,
            vx: (Math.random() - 0.5) * 1.2,
            vy: 1.8 + Math.random() * 2.2,
            gravity: 0.025,
            drag: 0.992,
            size: 4.5 + Math.random() * 3.5,
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.22,
            swayAmp: 0.65,
            swayFreq: 3.5,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.95,
            life: 0,
            maxLife: 2.1 + Math.random() * 0.8,
            color: goldPalette[i % goldPalette.length],
            secondaryColor: '#FFFBEB',
          });
        }
      };

      const spawnShockwave = () => {
        const cx = W * 0.5;
        const cy = 96;
        [0, 1, 2].forEach((idx) => {
          list.push({
            kind: 'ring',
            x: cx,
            y: cy,
            vx: 3.4 + idx * 1.1,
            vy: 0,
            gravity: 0,
            drag: 1,
            size: 10 + idx * 14,
            rot: 0,
            vRot: 0,
            swayAmp: 0,
            swayFreq: 0,
            phase: 0,
            alpha: 0.85 - idx * 0.18,
            life: 0,
            maxLife: 1.4 + idx * 0.2,
            color: idx % 2 === 0 ? '#00F5D4' : '#818CF8',
          });
        });

        for (let i = 0; i < 45; i++) {
          const ang = (Math.PI * 2 * i) / 45 + Math.random() * 0.15;
          const spd = 2.2 + Math.random() * 4.2;
          list.push({
            kind: 'spark',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            gravity: 0.04,
            drag: 0.95,
            size: 1.8 + Math.random() * 2,
            rot: 0,
            vRot: 0,
            swayAmp: 0,
            swayFreq: 0,
            phase: 0,
            alpha: 0.95,
            life: 0,
            maxLife: 1.3 + Math.random() * 0.6,
            color: i % 2 === 0 ? '#00F5D4' : '#A5F3FC',
          });
        }
      };

      const spawnFireflies = (count: number) => {
        for (let i = 0; i < count; i++) {
          list.push({
            kind: 'firefly',
            x: 20 + Math.random() * (W - 40),
            y: H * (0.45 + Math.random() * 0.5),
            vx: (Math.random() - 0.5) * 0.8,
            vy: -(0.9 + Math.random() * 1.5),
            gravity: -0.008,
            drag: 0.99,
            size: 2.2 + Math.random() * 2,
            rot: 0,
            vRot: 0,
            swayAmp: 0.8,
            swayFreq: 2.5,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.95,
            life: 0,
            maxLife: 2.2 + Math.random() * 0.7,
            color: i % 3 === 0 ? '#00F5D4' : '#FFB703',
          });
        }
      };

      const spawnDiamonds = (count: number) => {
        for (let i = 0; i < count; i++) {
          list.push({
            kind: 'diamond',
            x: 18 + Math.random() * (W - 36),
            y: 35 + Math.random() * (H - 70),
            vx: (Math.random() - 0.5) * 0.5,
            vy: -0.35 - Math.random() * 0.65,
            gravity: 0,
            drag: 0.99,
            size: 3.5 + Math.random() * 3.5,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 0.04,
            swayAmp: 0.25,
            swayFreq: 3,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.95,
            life: 0,
            maxLife: 1.9 + Math.random() * 0.7,
            color: i % 2 === 0 ? '#A5F3FC' : '#C7D2FE',
          });
        }
      };

      const spawnShootingStars = (count: number) => {
        for (let i = 0; i < count; i++) {
          const startX = W * (0.35 + Math.random() * 0.65);
          const startY = Math.random() * (H * 0.55);
          const speed = 5.5 + Math.random() * 3.5;
          list.push({
            kind: 'star',
            x: startX,
            y: startY,
            vx: -speed * 0.82,
            vy: speed * 0.58,
            gravity: 0,
            drag: 0.995,
            size: 2.2 + Math.random() * 1.4,
            rot: 0,
            vRot: 0,
            swayAmp: 0,
            swayFreq: 0,
            phase: 0,
            alpha: 0.95,
            life: 0,
            maxLife: 1.1 + Math.random() * 0.55,
            color: i % 2 === 0 ? '#00F5D4' : '#FFD700',
          });
        }
      };

      // 10 Unique Celebrations — One Distinct Feeling Per Question!
      switch (stepNumber) {
        case 1:
          // Q1: Sunehri Zari Fountain
          spawnZariFountain(54);
          break;
        case 2:
          // Q2: Gulab & Genday ke Phoolon ki Pattiyan
          spawnFlowerPetals(42);
          break;
        case 3:
          // Q3: Cyan Neon Energy Shockwave
          spawnShockwave();
          break;
        case 4:
          // Q4 (Free Checkup Complete Milestone): Royal Phool + Sunehri Zari
          spawnFlowerPetals(32);
          spawnZariRain(44);
          break;
        case 5:
          // Q5: Chamakte Hue Jugnu (Golden Fireflies)
          spawnFireflies(38);
          break;
        case 6:
          // Q6: Diamond & Crystal Zari Glitter
          spawnDiamonds(48);
          break;
        case 7:
          // Q7: Aurora Light Ribbons + Stardust
          auroraModeRef.current = { active: true, elapsed: 0, duration: 2.5 };
          spawnFireflies(20);
          break;
        case 8:
          // Q8: Shooting Stars (Toot'te Hue Sitare)
          spawnShootingStars(15);
          spawnDiamonds(22);
          break;
        case 9:
          // Q9 (Idea Mode 100% Finale / Career Q9): Shahi Phoolon Aur Gold Shower
          spawnFlowerPetals(40);
          spawnZariFountain(42);
          break;
        default:
          // Q10 (Career Mode 100% Grand Championship Finale)
          auroraModeRef.current = { active: true, elapsed: 0, duration: 2.8 };
          spawnFlowerPetals(45);
          spawnZariRain(50);
          spawnShootingStars(10);
          break;
      }

      startAnimationLoop();
    },
    [startAnimationLoop]
  );

  // Detect question completion vs mode switch/restart
  useEffect(() => {
    if (prevModeRef.current !== counselorMode) {
      prevModeRef.current = counselorMode;
      prevAnsweredRef.current = answeredCount;
      setCelebrationStep(null);
      setHighlightedNumber(null);
      setIdeaRadar(null);
      return;
    }

    if (answeredCount > prevAnsweredRef.current) {
      const step = Math.min(10, Math.max(1, answeredCount));
      setCelebrationStep(step);
      setHighlightedNumber(answeredCount);
      triggerStepCelebration(step);

      let raf1 = 0;
      let raf2 = 0;
      if (isIdea) {
        // 4s Venture Radar poll: 20% -> 40% -> 60% -> 80% -> 100%
        setIdeaRadar({ step, fill: (step - 1) * 20 });
        raf1 = window.requestAnimationFrame(() => {
          raf2 = window.requestAnimationFrame(() => {
            setIdeaRadar({ step, fill: step * 20 });
          });
        });
      }

      const timer = window.setTimeout(
        () => {
          setCelebrationStep(null);
          setHighlightedNumber(null);
          setIdeaRadar(null);
        },
        isIdea ? IDEA_RADAR_DURATION_MS : 2400
      );

      prevAnsweredRef.current = answeredCount;
      return () => {
        window.clearTimeout(timer);
        if (raf1) window.cancelAnimationFrame(raf1);
        if (raf2) window.cancelAnimationFrame(raf2);
      };
    }

    prevAnsweredRef.current = answeredCount;
  }, [answeredCount, counselorMode, isIdea, triggerStepCelebration]);

  useEffect(() => {
    if (!isIdea && activeMilestoneSegment !== null) {
      const stepToTrigger =
        activeMilestoneSegment === 7
          ? 10
          : activeMilestoneSegment === 0
          ? 1
          : activeMilestoneSegment;
      setCelebrationStep(stepToTrigger);
      setHighlightedNumber(activeMilestoneSegment > 0 ? activeMilestoneSegment : null);
      triggerStepCelebration(stepToTrigger);
    } else if (activeMilestoneSegment === null) {
      setHighlightedNumber(null);
    }
  }, [isIdea, activeMilestoneSegment, triggerStepCelebration]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Dynamic Progressive Glow Intensity as user completes more questions
  const glowIntensity = 0.14 + progressRatio * 0.34;
  const isCelebrating =
    celebrationStep !== null || (!isIdea && activeMilestoneSegment !== null);

  const dynamicBorderClass = isCelebrating
    ? 'shadow-[0_0_42px_rgba(129, 140, 248,0.32),0_0_24px_rgba(129, 140, 248,0.22)]'
    : 'shadow-[0_24px_56px_rgba(0,0,0,0.8)]';

  return (
    <aside
      ref={containerRef}
      className={`beam-gold-black beam-thick beam-slow sv-surface-card relative flex h-full w-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl bg-[#050508] p-4 sm:p-5 transition-all duration-500 ${dynamicBorderClass}`}
    >
      {/* Progressive Ambient Lighting Orbs Behind Content */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Top-Right Mode Aura Orb */}
        <div
          className="absolute -top-14 -right-14 h-48 w-48 rounded-full transition-all duration-700"
          style={{
            background: isIdea
              ? `radial-gradient(circle, rgba(129, 140, 248,${glowIntensity}) 0%, rgba(129, 140, 248,${
                  glowIntensity * 0.55
                }) 45%, transparent 72%)`
              : `radial-gradient(circle, rgba(129, 140, 248,${glowIntensity}) 0%, rgba(99, 102, 241,${
                  glowIntensity * 0.55
                }) 45%, transparent 72%)`,
          }}
        />
        {/* Bottom-Left Progressive Glow */}
        <div
          className="absolute -bottom-16 -left-16 h-52 w-52 rounded-full transition-all duration-700"
          style={{
            background: isIdea
              ? `radial-gradient(circle, rgba(129, 140, 248,${glowIntensity}) 0%, transparent 70%)`
              : `radial-gradient(circle, rgba(99, 102, 241,${glowIntensity * 0.85}) 0%, transparent 70%)`,
          }}
        />
      </div>

      {/* 60fps Celebration Canvas Overlay (Phool, Zari, Shockwave, Fireflies, Stars) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
              {isIdea ? 'Business Intelligence & Idea Validation' : copy.dossierTitle}
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {isIdea
                ? '5 Submits • Complete Founder & Venture Audit'
                : copy.dossierSubtitle}
            </p>
          </div>
          <span
            className={`font-mono text-sm font-bold whitespace-nowrap transition-transform duration-300 ${
              isCelebrating
                ? 'scale-110 text-[#C7D2FE]'
                : isIdea
                ? 'text-[#818CF8]'
                : 'text-[#C7D2FE]'
            }`}
          >
            {progressPercent}%
          </span>
        </div>

        {/* Progress Meter */}
        <div className="mt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08] p-[1px]">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${
                isIdea
                  ? 'from-[#818CF8] via-[#818CF8] to-[#818CF8]'
                  : 'from-[#818CF8] via-[#6366F1] to-[#818CF8]'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>{copy.progressLabel}</span>
            <span className="font-mono text-[#F8FAFC]">
              {answeredCount}/{fields.length}
            </span>
          </div>
        </div>

        {!isPaid && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#818CF8]/35 bg-[#818CF8]/10 px-3 py-2 text-[11px] leading-snug text-[#C7D2FE]">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
            <span>
              <span className="font-bold">
                One-time PKR {consultationFeePkr}
              </span>{' '}
              {isIdea
                ? 'unlocks all 5 Submit audits.'
                : 'unlocks all 7 Submits (Q01–Q27) & your full dashboard.'}
            </span>
          </div>
        )}

        {/* Sleek Landing Page Deal Context Pill (Career Mode Only) */}
        {!isIdea && selectedDealContext && (
          <div
            title={selectedDealContext.dealTitle}
            className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#818CF8]/35 bg-[#0C0B14]/95 px-2.5 py-1.5 text-[11px]"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Sparkles className="h-3 w-3 shrink-0 text-[#818CF8]" />
              <span className="truncate font-semibold text-[#F8FAFC]">
                {language === 'roman' ? 'Selected Interest:' : 'Selected Interest:'}{' '}
                <span className="text-[#A5B4FC]">
                  {selectedDealContext.isFullDeal
                    ? `Full ${dealCodeLabel}`
                    : dealCodeLabel}
                </span>
              </span>
            </div>
            <span className="shrink-0 font-mono text-[10px] font-bold text-[#C7D2FE]">
              {selectedDealContext.isFullDeal
                ? `${selectedDealContext.selectedCourses.length} Courses`
                : `${selectedDealContext.selectedCourses.length} Custom`}
            </span>
          </div>
        )}

        {/* Dossier Fields */}
        {isIdea ? (
          <div className="relative mt-3 flex min-h-0 flex-1 flex-col">
            <style>{`
              @keyframes idea-laser {
                0%, 100% { box-shadow: 0 0 10px rgba(129, 140, 248,0.35), 0 0 0 rgba(129, 140, 248,0); }
                50% { box-shadow: 0 0 22px rgba(129, 140, 248,0.6), 0 0 14px rgba(129, 140, 248,0.45); }
              }
            `}</style>

            {/* 4s Venture Viability Radar Poll banner */}
            {ideaRadar && (
              <div className="mb-2 rounded-xl border border-[#818CF8]/70 bg-gradient-to-r from-[#818CF8]/20 via-[#06070B]/90 to-[#818CF8]/20 px-3 py-2 [animation:idea-laser_1.4s_ease-in-out_infinite]">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#C7D2FE]">
                  <Zap className="h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                  <span className="truncate">
                    {`⚡ ${IDEA_SUBMITS[ideaRadar.step - 1]?.submitCode}: ${
                      IDEA_SUBMITS[ideaRadar.step - 1]?.title
                    } — Unlocked! Venture Score: ${ideaRadar.step * 20}%`}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#818CF8] to-[#818CF8]"
                    style={{
                      width: `${ideaRadar.fill}%`,
                      transition: `width ${IDEA_RADAR_DURATION_MS - 600}ms ease-out`,
                    }}
                  />
                </div>
                <p className="mt-1 text-[10px] font-medium text-[#94A3B8]">
                  {ideaRadar.step >= IDEA_SUBMITS.length
                    ? 'Venture Viability Radar 100% — Final Idea Blueprint tayar ho raha hai...'
                    : 'Venture Viability Radar Poll — agla Submit shuru hone wala hai...'}
                </p>
              </div>
            )}

            <div className="no-scrollbar max-h-[440px] lg:max-h-none flex-1 space-y-1.5 overflow-y-auto pr-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {fields.map((f, idx) => {
                const stat = ideaSubmitStats[idx];
                const locked = !isPaid;
                const isSubmitted = isPaid && stat.complete;
                const isActiveStep = isPaid && idx === ideaActiveSubmitIdx;
                const justCompleted = highlightedNumber === f.number;
                const subPct = stat.total
                  ? Math.round((Math.min(stat.answered, stat.total) / stat.total) * 100)
                  : 0;
                const subStepDisplay = Math.min(stat.answered + 1, stat.total);
                const glow = justCompleted || isSubmitted || isActiveStep;

                return (
                  <div
                    key={f.id}
                    style={
                      glow
                        ? {
                            animation: `idea-laser ${
                              justCompleted ? '1.2s' : '2.8s'
                            } ease-in-out infinite`,
                          }
                        : undefined
                    }
                    className={`rounded-xl border px-2.5 py-2 backdrop-blur-sm transition-all duration-300 ${
                      justCompleted
                        ? 'border-[#818CF8]/85 bg-gradient-to-r from-[#818CF8]/20 via-[#818CF8]/15 to-transparent'
                        : isActiveStep
                        ? 'border-[#818CF8]/70 bg-gradient-to-r from-[#818CF8]/12 via-[#818CF8]/8 to-[#0C0B14]/90'
                        : isSubmitted
                        ? 'border-[#818CF8]/50 bg-[#0C0B14]/85'
                        : 'border-white/[0.08] bg-[#0C0B14]/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                              isSubmitted
                                ? 'border-[#818CF8]/50 bg-[#818CF8]/15 text-[#818CF8]'
                                : isActiveStep
                                ? 'border-[#818CF8]/55 bg-[#818CF8]/15 text-[#818CF8]'
                                : 'border-white/[0.1] bg-white/[0.04] text-[#818CF8]'
                            }`}
                          >
                            {f.submitCode}
                          </span>
                          <span
                            className={`truncate font-display text-xs font-bold ${
                              isSubmitted || isActiveStep ? 'text-white' : 'text-[#E2E8F0]'
                            }`}
                          >
                            {f.label}
                          </span>
                        </div>
                        {f.subtitle && (
                          <p className="mt-1 line-clamp-1 text-[10.5px] leading-snug text-[#94A3B8]">
                            {f.subtitle}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 pt-0.5">
                        {locked ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#818CF8]/45 bg-[#818CF8]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#818CF8]">
                            <Lock className="h-2.5 w-2.5" />
                            <span>Locked</span>
                          </span>
                        ) : isSubmitted ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#818CF8]">
                            <CheckCircle2 className="h-3 w-3 text-[#818CF8]" />
                            <span>✓ Completed ({stat.total}/{stat.total})</span>
                          </span>
                        ) : isActiveStep ? (
                          <span className="font-mono text-[10px] font-bold text-[#818CF8]">
                            Q {subStepDisplay}/{stat.total}
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] font-semibold text-[#94A3B8]/70">
                            Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {isPaid && (isActiveStep || isSubmitted) && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#818CF8] to-[#818CF8] transition-all duration-500"
                            style={{ width: `${isSubmitted ? 100 : subPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[9.5px] font-semibold text-[#94A3B8] tabular-nums">
                          {Math.min(stat.answered, stat.total)}/{stat.total}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="no-scrollbar mt-3 max-h-[440px] lg:max-h-none flex-1 space-y-1.5 overflow-y-auto pr-0.5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {fields.map((f, idx) => {
              const stat = careerSubmitStats[idx] || {
                total: 4,
                answered: 0,
                complete: false,
                summaryTrait: '',
              };
              const locked = !isPaid;
              const isSubmitted = isPaid && stat.complete;
              const isActiveStep =
                isPaid &&
                !isSubmitted &&
                (careerActiveSubmitIdx >= 0
                  ? idx === careerActiveSubmitIdx
                  : idx === currentQuestionIndex);
              const justCompleted =
                highlightedNumber === f.number ||
                activeMilestoneSegment === f.number;

              const subTotal = stat.total;
              const subAnsweredCount = stat.answered;
              const subStepDisplay = Math.min(subAnsweredCount + 1, subTotal);
              const subProgressPct =
                subTotal > 0
                  ? Math.round(
                      (Math.min(subAnsweredCount, subTotal) / subTotal) * 100
                    )
                  : 0;

              return (
                <div
                  key={f.id}
                  className={`rounded-xl border px-2.5 py-2 transition-all duration-300 ${
                    justCompleted
                      ? 'border-[#818CF8]/80 bg-gradient-to-r from-[#818CF8]/18 via-[#6366F1]/12 to-transparent'
                      : isActiveStep
                      ? 'border-[#818CF8]/55 bg-gradient-to-r from-[#818CF8]/12 via-[#6366F1]/10 to-[#0C0B14]/90'
                      : isSubmitted
                      ? 'border-[#818CF8]/35 bg-[#0C0B14]/85'
                      : 'border-white/[0.08] bg-[#0C0B14]/65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                            isSubmitted
                              ? 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]'
                              : isActiveStep
                              ? 'border-[#818CF8]/50 bg-[#818CF8]/15 text-[#C7D2FE]'
                              : 'border-white/[0.1] bg-white/[0.04] text-[#818CF8]'
                          }`}
                        >
                          {f.submitCode}
                        </span>
                        {f.questionRange && (
                          <span className="inline-flex shrink-0 items-center rounded border border-white/[0.08] bg-white/[0.03] px-1 py-0.5 font-mono text-[9px] font-semibold text-[#94A3B8]">
                            {f.questionRange}
                          </span>
                        )}
                        <span
                          className={`truncate font-display text-xs font-bold ${
                            isSubmitted || isActiveStep
                              ? 'text-[#F8FAFC]'
                              : 'text-[#CBD5E1]'
                          }`}
                        >
                          {f.label}
                        </span>
                      </div>

                      {f.subtitle && (
                        <p className="mt-1 line-clamp-1 text-[10.5px] leading-snug text-[#94A3B8]">
                          {f.subtitle}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 pt-0.5">
                      {locked ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#818CF8]/30 bg-[#131120] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#CBD5E1]">
                          <Lock className="h-2.5 w-2.5 text-[#818CF8]" />
                          <span>Locked</span>
                        </span>
                      ) : isSubmitted ? (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#A5B4FC]">
                          <CheckCircle2 className="h-3 w-3 text-[#818CF8]" />
                          <span>
                            ✓ Completed ({subTotal}/{subTotal})
                          </span>
                        </span>
                      ) : isActiveStep ? (
                        <span className="font-mono text-[10px] font-bold text-[#C7D2FE]">
                          Q {subStepDisplay}/{subTotal}
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] font-semibold text-[#94A3B8]/70">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>

                  {isPaid && (isActiveStep || isSubmitted) && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isSubmitted
                              ? 'bg-gradient-to-r from-[#818CF8] to-[#A5B4FC]'
                              : 'bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#818CF8]'
                          }`}
                          style={{
                            width: `${isSubmitted ? 100 : subProgressPct}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[9.5px] font-semibold text-[#94A3B8] tabular-nums">
                        {Math.min(subAnsweredCount, subTotal)}/{subTotal}
                      </span>
                    </div>
                  )}

                  {isSubmitted && f.value && (
                    <p
                      title={f.value}
                      className={`mt-1 truncate border-t border-white/[0.06] pt-1 text-[11px] font-medium ${
                        justCompleted ? 'text-[#C7D2FE]' : 'text-[#A5B4FC]'
                      }`}
                    >
                      {f.value}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!isPaid && answeredCount >= paywallTriggerAfterQuestion && (
        <button
          type="button"
          onClick={onTriggerPaywall}
          className="amber-cta relative z-10 mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold text-[#050508]"
        >
          <Sparkles className="h-4 w-4" />
          <span>{copy.unlockButton.replace(/\b(499|99)\b/, String(consultationFeePkr))}</span>
        </button>
      )}
    </aside>
  );
};