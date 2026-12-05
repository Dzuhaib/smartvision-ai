// AIChatCounselor.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  FolderLock,
  Lightbulb,
  Lock,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  X,
  Zap,
} from 'lucide-react';
import {
  AnswerSubmissionMeta,
  CareerMcqOptionKey,
  CareerQuestionId27,
  ChatMessage,
  CounselorMode,
  IdeaAnswers,
  Language,
  SelectedDealContext,
  StudentAnswers,
} from '../types/career';
import {
  INTERVIEW_QUESTIONS,
  SMART_LEARNING_DEALS,
  UI_COPY,
  extractFirstName,
} from '../data/careerData';
import {
  CAREER_QUESTIONS_27,
  getAnsweredCareerCount27,
  getCareerCompletionMessageText,
  getCareerQuestion27,
  getCareerSubmitByNumber,
  getCareerSubmitOpeningText,
  getCareerSubmitReactionPhrase,
  getNextUnansweredCareerQuestion,
} from '../data/careerAssessment27';
import { IDEA_QUESTIONS } from '../data/ideaData';
import { IDEA_SUBMITS, LiveDossierSidebar } from './LiveDossierSidebar';
import { FatimaHologramCanvas } from './FatimaHologramCanvas';
import { InputMethod } from '../types/telemetry';
import { telemetryStore } from '../services/telemetryStore';
import {
  acquirePlaybackLock,
  cancelSpeechUtterance,
  deduplicateVoiceText,
  installSpeechSynthesisUnlock,
  isPlaybackLocked,
  releasePlaybackLock,
  speakUtteranceWithFallback,
  unlockSpeechSynthesis,
} from '../utils/speechVoiceEngine';
import { sanitizeTextInput } from '../utils/inputSanitizer';
import fatimaHeaderAvatar from '../assets/images/regenerated_image_1795463325554.png';
import fatimaMessageAvatar from '../assets/images/regenerated_image_1795463331266.png';

interface AIChatCounselorProps {
  language: Language;
  counselorMode: CounselorMode;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
  messages: ChatMessage[];
  currentQuestionIndex: number;
  isAiTypingExternal?: boolean;
  activeMilestoneSegment?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | null;
  ideaMilestoneStep?: 1 | 2 | 3 | 4 | 5 | null;
  paywallTriggerAfterQuestion: number;
  consultationFeePkr: number;
  isPaid: boolean;
  isComplete: boolean;
  savedReportsCount?: number;
  activeSessionTransactionId?: string | null;
  selectedDealContext?: SelectedDealContext | null;
  onSelectMode: (mode: CounselorMode) => void;
  onSubmitAnswer: (
    answerText: string,
    inputMethod: InputMethod,
    meta?: AnswerSubmissionMeta
  ) => void;
  onOpenPaywall: () => void;
  onGoToDashboard: () => void;
  onRestartInterview: () => void;
  onOpenVault?: () => void;
  onStartNewCheck?: (mode: CounselorMode) => void;
  /** Required: true once user has completed login/signup. Voice Intro #1 only fires when this is true. */
  isUserLoggedIn: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
    length: number;
  };
}

type CareerIntroStage =
  | 'loading_1'
  | 'playing_1'
  | 'ready_start'
  | 'loading_2'
  | 'playing_2'
  | 'ready_next_1'
  | 'loading_3'
  | 'playing_3'
  | 'ready_next_2'
  | 'loading_4'
  | 'playing_4'
  | 'ready_plan'
  | 'completed';

interface CareerIntroStepConfig {
  audioSources: string[];
  text: string;
  minExpectedMs: number;
  fallbackDurationMs: number;
  readyStage: CareerIntroStage;
}

const CAREER_INTRO_STEPS: Partial<Record<CareerIntroStage, CareerIntroStepConfig>> = {
  playing_1: {
    audioSources: ['/audio/career/intro-1.mp3', '/audio/career/intro-1.mpeg'],
    text: 'Assalam-o-Alaikum! Main hoon Fatima Zara, aapki smart aur dostana saathi. Aapse milkar bahut khushi hui. To bataiye, kya hum ek khoobsurat guftagu shuru karein?',
    minExpectedMs: 8500,
    fallbackDurationMs: 11200,
    readyStage: 'ready_start',
  },
  playing_2: {
    audioSources: ['/audio/career/intro-2.mp3', '/audio/career/intro-2.mpeg'],
    text: 'Ek baat bataun? Tum doosron se itne mukhtalif ho na... to phir apna raasta bhi doosron jaisa kyun chun rahe ho? Kabhi socha hai tumhare andar asal talent kya hai? Chalo, ab khud ko zara daryaft karte hain. Next!',
    minExpectedMs: 13500,
    fallbackDurationMs: 17200,
    readyStage: 'ready_next_1',
  },
  playing_3: {
    audioSources: ['/audio/career/intro-3.mp3', '/audio/career/intro-3.mpeg'],
    text: 'Shayad tum bhi yahi soch rahe ho na ke talent to hai, bas samajh nahi aata use istemal kahan karna hai. Fikar mat karo yaar, ab andaze nahi lagane. Next dabao, aage tumhare liye ek dilchasp cheez hai.',
    minExpectedMs: 11000,
    fallbackDurationMs: 14200,
    readyStage: 'ready_next_2',
  },
  playing_4: {
    audioSources: ['/audio/career/intro-4.mp3', '/audio/career/intro-4.mpeg'],
    text: 'Bas! Ab tumhein khud ko samajhne ka waqt aa gaya hai. Tumhari dilchaspi, salahiyat aur shakhsiyat ke mutabiq hum tumhein sahi career ki samt dikhayenge. Ab qismat ke sahare nahi, apni salahiyat ke sahare aage barho. Chalo, apna plan hasil karo!',
    minExpectedMs: 12000,
    fallbackDurationMs: 15200,
    readyStage: 'ready_plan',
  },
};

const CAREER_OPEN_ENDED_TEXT_IDS = new Set<CareerQuestionId27>([
  'Q01',
  'Q03',
  'Q08',
  'Q12',
  'Q16',
  'Q20',
  'Q27',
]);

const VALID_SHORT_URDU_ENGLISH_PHRASES = [
  /^abhi\s+tak\s+nahi$/i,
  /^abhi\s+nahi$/i,
  /^kuch\s+nahi$/i,
  /^nahi\s+p[ae]?ta$/i,
  /^p[ae]?ta\s+nahi$/i,
  /^maloom\s+nahi$/i,
  /^no\s+idea$/i,
  /^not\s+yet$/i,
  /^not\s+sure$/i,
  /^none\s+yet$/i,
];

function validateCareerOpenEndedInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;

  if (VALID_SHORT_URDU_ENGLISH_PHRASES.some((re) => re.test(trimmed))) {
    return true;
  }

  if (/^[\d\s.,\-_+*/\\!@#$%^&*()=?:'"~`]+$/.test(trimmed)) {
    return false;
  }

  if (
    /(?:asdf|qwer|zxcv|hjkl|fghj|dfgh|cvbn|uiop|qazw|wsxe|edcr|12345|67890|abcdef)/i.test(
      trimmed
    )
  ) {
    return false;
  }

  if (/([a-zA-Z.!?,;:\-_*#])\1{3,}/i.test(trimmed)) {
    return false;
  }

  if (trimmed.length < 8) {
    return false;
  }

  const lettersOnly = trimmed.replace(/[^a-zA-Z\u0600-\u06FF]/g, '');
  if (lettersOnly.length < 4) {
    return false;
  }

  if (/[bcdfghjklmnpqrstvwxyz]{6,}/i.test(trimmed)) {
    return false;
  }

  const distinctChars = new Set(
    trimmed.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]/g, '')
  );
  if (distinctChars.size < 3) {
    return false;
  }

  return true;
}

// ---------------------------------------------------------------------------
// IDEA CHECK: 4-stage voice-guided intro (counselorMode === 'idea')
// ---------------------------------------------------------------------------
type IdeaIntroStep = 1 | 2 | 3 | 4 | 'completed';

interface IdeaIntroStepConfig {
  audioSources: string[];
  text: string;
  fallbackDurationMs: number;
}

const IDEA_INTRO_STEPS: IdeaIntroStepConfig[] = [
  {
    audioSources: ['/audio/idea/intro-1.mp3', '/audio/idea/intro-1.mp3.mp3'],
    text: 'Assalam-o-Alaikum. Main hoon Fatima Zehra, aapki smart aur dostana sathi. Kya aap jante hain? Ek chhota sa idea bhi ek bare kamyab business ki buniyad ban sakta hai. Lekin asal kamyabi tab milti hai jab aapka idea logon ki zaroorat poori kare aur market mein apni jagah banaye. To janab, kya aap tayyar hain apne idea ko samajhne aur uske kamyab hone ke imkanaat janchnay ke liye? Agar haan, to chaliye shuru karte hain.',
    fallbackDurationMs: 27000,
  },
  {
    audioSources: ['/audio/idea/intro-2.mp3', '/audio/idea/intro-2.mp3.mp3'],
    text: 'Suno... har idea sona nahi hota. Aur har achha idea tumhare liye sahi bhi nahi hota. Apni salahiyat, tajurbe aur wasail ko samjhe baghair qadam uthaoge to mehnat bhi zaya ho sakti hai, aur paisa bhi. To Next dabao, dekhte hain tumhare idea mein waqai kitna wazan hai.',
    fallbackDurationMs: 18000,
  },
  {
    audioSources: ['/audio/idea/intro-3.mp3', '/audio/idea/intro-3.mp3.mp3'],
    text: 'Aa gaye Next par? Shayad tum bhi yahi janna chahte ho ke kahin yeh idea sirf tumhein achha to nahi lag raha? Kahin haqeeqat mein yeh tumhare liye nuqsan ka sabab to nahi banega? To ek baat yaad rakhna, aglay sawalon mein apne idea ko sahi sabit karne ki koshish mat karna. Bas sach batana. Next dabao, ab asal jaanch shuru hoti hai.',
    fallbackDurationMs: 22000,
  },
  {
    audioSources: ['/audio/idea/intro-4.mp3', '/audio/idea/intro-4.mp3.mp3'],
    text: 'Dekho... kamyab hone ke liye har idea ke peeche bhagna zaroori nahi. Sahi idea ka intekhab zaroori hai. Tumhari salahiyat, tajurbe, wasail aur market ki haqeeqat ko samne rakh kar hum tumhein ek wazeh simt dein ge. Ab andazon par nahi, samajhdari se faisla karo. Apna plan hasil karo.',
    fallbackDurationMs: 20000,
  },
];

// One shared audio element for the whole Idea intro, so that a click anywhere in
// the app (landing hero, navbar, mode chip, New Check ...) can unlock it
// synchronously inside the user gesture before this component renders.
let ideaIntroAudioSingleton: HTMLAudioElement | null = null;
// Bumped by every owner of the shared element so stale unlock promises never
// pause / un-mute audio that a newer owner already took over.
let ideaAudioEpoch = 0;

const getIdeaIntroAudio = (): HTMLAudioElement => {
  if (!ideaIntroAudioSingleton) {
    ideaIntroAudioSingleton = new Audio();
    ideaIntroAudioSingleton.preload = 'auto';
  }
  return ideaIntroAudioSingleton;
};

/**
 * Call synchronously inside any click handler that opens / switches to Idea Check.
 * Pauses & resets whatever the shared Idea audio was doing and unlocks
 * /audio/idea/intro-1.mp3 for autoplay (muted play -> pause, so nothing is heard
 * unless the Idea intro itself starts the voice a moment later).
 */
export const primeIdeaIntroAudio = (): void => {
  try {
    const audio = getIdeaIntroAudio();
    const epoch = ++ideaAudioEpoch;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.src = IDEA_INTRO_STEPS[0].audioSources[0];
    audio.currentTime = 0;
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        // The Idea intro un-mutes the element before it plays for real;
        // only silence the unlock-play if nobody took over meanwhile.
        if (epoch === ideaAudioEpoch && audio.muted) {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
        }
      }).catch(() => {
        if (epoch === ideaAudioEpoch) audio.muted = false;
      });
    } else {
      audio.muted = false;
    }
  } catch {
    // ignore: the intro falls back to the "Tap to Hear Voice" button
  }
};

/** Pause & reset the shared Idea audio (used when leaving Idea Check). */
export const stopIdeaIntroAudio = (): void => {
  ideaAudioEpoch += 1;
  try {
    if (!ideaIntroAudioSingleton) return;
    const audio = ideaIntroAudioSingleton;
    audio.onended = null;
    audio.onplaying = null;
    audio.onerror = null;
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
  } catch {
    // ignore
  }
};

interface ActiveSegmentVoiceState {
  messageId: string;
  audioUrl: string;
  fullText: string;
  visibleWords: number;
  totalWords: number;
  isLoading: boolean;
  isPlaying: boolean;
  audioBlocked: boolean;
}

const countWords = (text: string): number => {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
};

const getWordSlicePreservingNewlines = (
  text: string,
  visibleWordCount: number
): string => {
  if (visibleWordCount <= 0) return '';
  const tokens = text.match(/\S+|\s+/g);
  if (!tokens) return text;
  let seenWords = 0;
  let out = '';
  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      if (seenWords > 0 && seenWords < visibleWordCount) {
        out += token;
      }
      continue;
    }
    if (seenWords >= visibleWordCount) break;
    out += token;
    seenWords += 1;
  }
  return out;
};

const getImageCandidates = (baseSrc: string): string[] => {
  const fileName = baseSrc.split('/').pop() || '';
  return Array.from(
    new Set([
      baseSrc,
      `${baseSrc}.jpg`,
      `${baseSrc}.jpeg`,
      baseSrc.replace(/\.jpg$/i, '.jpeg'),
      ...(fileName
        ? [
            `/images/games/${fileName}`,
            `/images/games/${fileName}.jpg`,
            `/images/games/${fileName}.jpeg`,
          ]
        : []),
    ])
  );
};

const ResilientGameImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const candidates = getImageCandidates(src);
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [src]);

  const activeSrc = candidates[Math.min(candidateIdx, candidates.length - 1)];

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading="eager"
      onError={() => {
        setCandidateIdx((prev) =>
          prev + 1 < candidates.length ? prev + 1 : prev
        );
      }}
      className={className}
    />
  );
};

export const AIChatCounselor: React.FC<AIChatCounselorProps> = ({
  language,
  counselorMode,
  answers,
  ideaAnswers,
  messages,
  currentQuestionIndex,
  isAiTypingExternal = false,
  activeMilestoneSegment = null,
  ideaMilestoneStep = null,
  paywallTriggerAfterQuestion,
  consultationFeePkr,
  isPaid,
  isComplete,
  savedReportsCount: _savedReportsCount = 0,
  activeSessionTransactionId,
  selectedDealContext,
  onSelectMode,
  onSubmitAnswer,
  onOpenPaywall,
  onGoToDashboard,
  onRestartInterview,
  onOpenVault,
  onStartNewCheck,
  isUserLoggedIn,
}) => {
  const copy = UI_COPY[language].chat;
  const [inputValue, setInputValue] = useState('');
  const [milestonePollPct, setMilestonePollPct] = useState(0);
  const [ideaMilestonePct, setIdeaMilestonePct] = useState(0);
  const [ideaMultiSelected, setIdeaMultiSelected] = useState<string[]>([]);
  const [isOtherModeFocused, setIsOtherModeFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [usedVoiceForCurrent, setUsedVoiceForCurrent] = useState(false);
  const [voiceToast, setVoiceToast] = useState<string | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [pendingNewCheckMode, setPendingNewCheckMode] =
    useState<CounselorMode | null>(null);
  const [inlineOtherQuestionId, setInlineOtherQuestionId] =
    useState<CareerQuestionId27 | null>(null);
  const [inlineOtherText, setInlineOtherText] = useState('');
  const [trollGuardError, setTrollGuardError] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const chipsScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const questionShownAtRef = useRef<number>(Date.now());

  const isIdea = counselorMode === 'idea';
  const isFreshCareerSession =
    counselorMode === 'career' &&
    currentQuestionIndex === 0 &&
    Object.keys(answers).length === 0 &&
    !isPaid;

  const [introStage, setIntroStage] = useState<CareerIntroStage>(() =>
    isFreshCareerSession ? 'loading_1' : 'completed'
  );
  const [introVoice1WordsCount, setIntroVoice1WordsCount] = useState(0);
  const [introVoice2WordsCount, setIntroVoice2WordsCount] = useState(0);
  const [introVoice3WordsCount, setIntroVoice3WordsCount] = useState(0);
  const [introVoice4WordsCount, setIntroVoice4WordsCount] = useState(0);
  const [introAudioBlocked, setIntroAudioBlocked] = useState(false);

 // Login Gate + Ready State for Voice Intro #1
  const [showLoginGate, setShowLoginGate] = useState(false);
  const [voiceIntroReady, setVoiceIntroReady] = useState(false);
  const voiceIntroDelayRef = useRef<number | null>(null);

  const introAudioRef = useRef<HTMLAudioElement | null>(null);
  const stageTimerRef = useRef<number | null>(null);
  const wordIntervalRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const manualAdvanceRef = useRef<(() => void) | null>(null);
  const prevFreshCareerRef = useRef(isFreshCareerSession);
  const prevFirstMsgIdRef = useRef(messages[0]?.id || '');
  const prevLanguageRef = useRef(language);

  const segmentAudioRef = useRef<HTMLAudioElement | null>(null);
  const segmentRafRef = useRef<number | null>(null);
  const segmentFallbackTimerRef = useRef<number | null>(null);
  const segmentCancelRef = useRef<(() => void) | null>(null);
  const completedSegmentVoiceIdsRef = useRef<Set<string>>(new Set());
  const spokenMilestoneKeysRef = useRef<Set<string>>(new Set());
  const [activeSegmentVoice, setActiveSegmentVoice] =
    useState<ActiveSegmentVoiceState | null>(null);

  const isCareerIntroActive =
    counselorMode === 'career' && introStage !== 'completed';

  // Handle login gate: show login modal until user is logged in
  useEffect(() => {
    if (!isUserLoggedIn) {
      setShowLoginGate(true);
      setVoiceIntroReady(false);
      if (voiceIntroDelayRef.current !== null) {
        window.clearTimeout(voiceIntroDelayRef.current);
        voiceIntroDelayRef.current = null;
      }
      return;
    }

    setShowLoginGate(false);
    setVoiceIntroReady(true);
  }, [isUserLoggedIn]);
  // ---- Idea Check 4-stage voice intro state ----
  const isFreshIdeaSession =
    isIdea &&
    currentQuestionIndex === 0 &&
    Object.keys(ideaAnswers || {}).length === 0 &&
    !isPaid;
  const [ideaIntroStep, setIdeaIntroStep] = useState<IdeaIntroStep>(() =>
    isFreshIdeaSession ? 1 : 'completed'
  );
  const [ideaWordCounts, setIdeaWordCounts] = useState<number[]>([0, 0, 0, 0]);
  const [ideaStepFinished, setIdeaStepFinished] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);
  const [ideaSpeaking, setIdeaSpeaking] = useState(false);
  const [ideaAudioBlocked, setIdeaAudioBlocked] = useState(false);
  const [ideaStageLoading, setIdeaStageLoading] = useState<boolean>(
    () => isFreshIdeaSession
  );
  const ideaLoadingTimerRef = useRef<number | null>(null);
  const ideaWordIntervalRef = useRef<number | null>(null);
  const ideaSafetyTimerRef = useRef<number | null>(null);
  const ideaPlayTokenRef = useRef(0);
  const prevIdeaFreshRef = useRef(false);
  const prevIdeaFirstMsgIdRef = useRef('');
  const isIdeaIntroActive = isIdea && ideaIntroStep !== 'completed';
  const ideaStepNum: number = typeof ideaIntroStep === 'number' ? ideaIntroStep : 4;

  const effectiveIsTyping = isAiTypingExternal;
  const isCareerBusy =
    !isIdea && (isAiTypingExternal || activeMilestoneSegment !== null);
  const isIdeaBusy =
    isIdea && (isAiTypingExternal || ideaMilestoneStep !== null);
  const isWorkspaceBusy = isIdea ? isIdeaBusy : isCareerBusy;
  const lastChatMessage = messages[messages.length - 1];
  const isCareerVoicePlaying =
    !isIdea &&
    isPaid &&
    !isComplete &&
    !isCareerBusy &&
    !isCareerIntroActive &&
    (activeSegmentVoice !== null ||
      (lastChatMessage?.sender === 'ai' &&
        Boolean(lastChatMessage.voiceAudioUrl) &&
        !completedSegmentVoiceIdsRef.current.has(lastChatMessage.id)));
  const isIdeaVoicePendingOrPlaying =
    isIdea &&
    isPaid &&
    !isComplete &&
    !isIdeaBusy &&
    !isIdeaIntroActive &&
    (activeSegmentVoice !== null ||
      (lastChatMessage?.sender === 'ai' &&
        Boolean(lastChatMessage.voiceAudioUrl) &&
        !completedSegmentVoiceIdsRef.current.has(lastChatMessage.id)));

  const activeCareerSlot =
    !isIdea && !isComplete && !isCareerBusy
      ? getNextUnansweredCareerQuestion(answers)
      : null;
  const careerAnsweredCount27 =
    !isIdea ? getAnsweredCareerCount27(answers) : 0;
  const canShowCareerQuestion =
    Boolean(
      activeCareerSlot &&
        (isPaid ||
          activeCareerSlot.question.number <= paywallTriggerAfterQuestion)
    );

  const questionPool = isIdea ? IDEA_QUESTIONS : CAREER_QUESTIONS_27;
  const baseActiveQuestion = isIdea
    ? currentQuestionIndex < IDEA_QUESTIONS.length
      ? IDEA_QUESTIONS[currentQuestionIndex]
      : null
    : INTERVIEW_QUESTIONS[currentQuestionIndex] || null;

  const activeQuestion =
    !isIdea && canShowCareerQuestion && activeCareerSlot
      ? {
          id: activeCareerSlot.question.id,
          number: activeCareerSlot.question.number,
          label: activeCareerSlot.submit.title,
          prompt: activeCareerSlot.question.prompt,
          placeholder:
            activeCareerSlot.question.placeholder ||
            (activeCareerSlot.question.kind === 'visual_choice_with_other'
              ? {
                  roman:
                    'Upar tasveer ya Other card chunein (ya apna jawab likhein)...',
                  en: 'Tap one of the visual cards or Other above...',
                }
              : {
                  roman: 'Upar diye gaye options ya Other par click karein...',
                  en: 'Tap an option card or Other above...',
                }),
          chips: [] as string[],
          allowOtherButton: false,
        }
      : isIdea && baseActiveQuestion
      ? {
          ...baseActiveQuestion,
          chips: [],
          allowOtherButton: false,
        }
      : baseActiveQuestion
      ? { ...baseActiveQuestion, allowOtherButton: false }
      : null;

  const isWaitingForPaywall =
    !isPaid &&
    (isIdea
      ? currentQuestionIndex >= paywallTriggerAfterQuestion
      : Boolean(
          activeCareerSlot &&
            activeCareerSlot.question.number > paywallTriggerAfterQuestion
        ));
  const answeredCount = isIdea
    ? IDEA_QUESTIONS.filter((q) => Boolean(ideaAnswers[q.id])).length
    : careerAnsweredCount27;
  const progressPercent =
    questionPool.length > 0
      ? Math.round((answeredCount / questionPool.length) * 100)
      : 0;
  const activeFirstName = extractFirstName(
    isIdea
      ? ideaAnswers.nameAndAge
      : answers.nameAndAge ||
          answers.career_answers_27?.Q01?.textResponse
  );

  const clearIntroTimers = useCallback(() => {
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    if (wordIntervalRef.current !== null) {
      window.clearInterval(wordIntervalRef.current);
      wordIntervalRef.current = null;
    }
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const stopIntroAudioAndTimers = useCallback(() => {
    clearIntroTimers();
    manualAdvanceRef.current = null;
    const audio = introAudioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onloadedmetadata = null;
      audio.onplaying = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      } catch {
        // ignore audio reset error
      }
    }
  }, [clearIntroTimers]);

  const clearSegmentVoiceTimers = useCallback(() => {
    if (segmentRafRef.current !== null) {
      window.cancelAnimationFrame(segmentRafRef.current);
      segmentRafRef.current = null;
    }
    if (segmentFallbackTimerRef.current !== null) {
      window.clearTimeout(segmentFallbackTimerRef.current);
      segmentFallbackTimerRef.current = null;
    }
  }, []);

  const interruptSegmentVoice = useCallback(() => {
    segmentCancelRef.current?.();
    segmentCancelRef.current = null;
    clearSegmentVoiceTimers();
    const audio = segmentAudioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onloadedmetadata = null;
      audio.onplaying = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      try {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      } catch {
        // ignore audio reset error
      }
    }
    setActiveSegmentVoice((prev) => {
      if (prev) {
        completedSegmentVoiceIdsRef.current.add(prev.messageId);
      }
      return null;
    });
  }, [clearSegmentVoiceTimers]);

  const playSegmentVoiceWithWordSync = useCallback(
    (audioUrl: string, fullScriptText: string, messageId: string) => {
      // Strict single-playback lock: don't start if another audio (MP3 or TTS) is playing
      if (isPlaybackLocked()) {
        return;
      }
      if (!acquirePlaybackLock()) {
        return;
      }

      cancelSpeechUtterance();
      segmentCancelRef.current?.();
      segmentCancelRef.current = null;
      clearSegmentVoiceTimers();

      const cleanScriptText = deduplicateVoiceText(fullScriptText);
      const totalWords = Math.max(1, countWords(cleanScriptText));
      const estimatedDurationMs = Math.max(4500, totalWords * 340);
      const rootFallback = audioUrl
        .replace('/audio/career/', '/audio/')
        .replace('/audio/idea/', '/audio/');
      const candidates = Array.from(
        new Set([
          audioUrl,
          `${audioUrl}.mp3`,
          rootFallback,
          `${rootFallback}.mp3`,
          audioUrl.replace(/\.mp3$/i, '.mpeg'),
        ])
      );

      let cancelled = false;
      let validAudioActive = false;
      let audioDone = false;
      let wordsDone = false;
      let hasStartedReveal = false;
      let startFallbackTimerId: number | null = null;
      let targetDurationMs = estimatedDurationMs;
      let startedAt = performance.now();

      if (!segmentAudioRef.current) {
        segmentAudioRef.current = new Audio();
      }
      const audio = segmentAudioRef.current;

      const cleanupListeners = () => {
        audio.onended = null;
        audio.onloadedmetadata = null;
        audio.onplaying = null;
        audio.onerror = null;
        audio.ontimeupdate = null;
      };

      const clearStartFallbackTimer = () => {
        if (startFallbackTimerId !== null) {
          window.clearTimeout(startFallbackTimerId);
          startFallbackTimerId = null;
        }
      };

      const releaseLockAndFinish = () => {
        releasePlaybackLock();
        finishAll();
      };

      segmentCancelRef.current = () => {
        cancelled = true;
        clearStartFallbackTimer();
        clearSegmentVoiceTimers();
        cleanupListeners();
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
        releasePlaybackLock();
      };

      const finishAll = () => {
        if (cancelled) return;
        cancelled = true;
        segmentCancelRef.current = null;
        clearStartFallbackTimer();
        clearSegmentVoiceTimers();
        cleanupListeners();
        completedSegmentVoiceIdsRef.current.add(messageId);
        setActiveSegmentVoice((prev) =>
          prev?.messageId === messageId ? null : prev
        );
        releasePlaybackLock();
      };

      setActiveSegmentVoice({
        messageId,
        audioUrl,
        fullText: cleanScriptText,
        visibleWords: 0,
        totalWords,
        isLoading: true,
        isPlaying: false,
        audioBlocked: false,
      });

      const runWordSyncStep = () => {
        if (cancelled) return;
        const hasValidAudioClock =
          validAudioActive &&
          !audio.paused &&
          audio.currentTime > 0 &&
          Number.isFinite(audio.duration) &&
          audio.duration > 1.5;

        const elapsedMs = hasValidAudioClock
          ? audio.currentTime * 1000
          : performance.now() - startedAt;

        const effectiveSpanMs = hasValidAudioClock
          ? Math.max(1500, audio.duration * 1000 * 0.94)
          : Math.max(3000, targetDurationMs * 0.94);

        const progress = Math.min(1, Math.max(0, elapsedMs / effectiveSpanMs));
        const nextCount = Math.max(
          1,
          Math.min(totalWords, Math.ceil(progress * totalWords))
        );

        setActiveSegmentVoice((prev) => {
          if (!prev || prev.messageId !== messageId) return prev;
          if (prev.visibleWords === nextCount) return prev;
          return { ...prev, visibleWords: nextCount };
        });

        if (nextCount >= totalWords) {
          wordsDone = true;
          if (audioDone || !validAudioActive) {
            releaseLockAndFinish();
            return;
          }
        }

        segmentRafRef.current = window.requestAnimationFrame(runWordSyncStep);
      };

      const scheduleFallbackFinish = (remainingMs: number) => {
        if (segmentFallbackTimerRef.current !== null) {
          window.clearTimeout(segmentFallbackTimerRef.current);
        }
        segmentFallbackTimerRef.current = window.setTimeout(() => {
          if (cancelled) return;
          wordsDone = true;
          audioDone = true;
          releaseLockAndFinish();
        }, Math.max(400, remainingMs));
      };

      const revealNow = (blocked = false) => {
        if (cancelled || hasStartedReveal) return;
        hasStartedReveal = true;
        clearStartFallbackTimer();
        startedAt = performance.now();
        setActiveSegmentVoice((prev) =>
          prev?.messageId === messageId
            ? {
                ...prev,
                isLoading: false,
                isPlaying: !blocked,
                audioBlocked: blocked,
                visibleWords: Math.max(1, prev.visibleWords),
              }
            : prev
        );
        if (segmentRafRef.current === null) {
          segmentRafRef.current = window.requestAnimationFrame(runWordSyncStep);
        }
      };

      startFallbackTimerId = window.setTimeout(() => {
        if (cancelled || hasStartedReveal) return;
        validAudioActive = false;
        revealNow(true);
        scheduleFallbackFinish(estimatedDurationMs);
      }, 3000);

      const tryCandidate = (idx: number) => {
        if (cancelled) return;
        const candidateSrc = candidates[idx];
        if (!candidateSrc) {
          validAudioActive = false;
          revealNow(true);
          scheduleFallbackFinish(estimatedDurationMs);
          return;
        }

        cleanupListeners();
        audio.muted = false;
        audio.volume = 1;
        audio.preload = 'auto';
        audio.src = candidateSrc;
        audio.currentTime = 0;

        audio.onloadedmetadata = () => {
          if (cancelled) return;
          if (Number.isFinite(audio.duration) && audio.duration > 1.5) {
            targetDurationMs = audio.duration * 1000;
            validAudioActive = true;
          } else {
            validAudioActive = false;
          }
        };

        audio.onplaying = () => {
          if (cancelled) return;
          validAudioActive = true;
          revealNow(false);
        };

        audio.ontimeupdate = () => {
          if (cancelled || !validAudioActive) return;
          if (!hasStartedReveal && audio.currentTime > 0) {
            revealNow(false);
          }
          if (Number.isFinite(audio.duration) && audio.duration > 1.5) {
            const pct = Math.min(
              1,
              audio.currentTime / Math.max(1.5, audio.duration * 0.94)
            );
            const nextCount = Math.max(
              1,
              Math.min(totalWords, Math.ceil(pct * totalWords))
            );
            setActiveSegmentVoice((prev) => {
              if (!prev || prev.messageId !== messageId) return prev;
              if (prev.visibleWords >= nextCount) return prev;
              return { ...prev, visibleWords: nextCount };
            });
          }
        };

        audio.onended = () => {
          if (cancelled) return;
          if (!hasStartedReveal) {
            revealNow(false);
          }
          const elapsed = performance.now() - startedAt;
          if (elapsed < 1500) {
            validAudioActive = false;
            scheduleFallbackFinish(estimatedDurationMs - elapsed);
            return;
          }
          audioDone = true;
          wordsDone = true;
          releaseLockAndFinish();
        };

        audio.onerror = () => {
          if (cancelled) return;
          tryCandidate(idx + 1);
        };

        audio
          .play()
          .then(() => {
            if (cancelled) {
              releasePlaybackLock();
              return;
            }
            validAudioActive = true;
            if (!audio.paused && audio.currentTime > 0) {
              revealNow(false);
            }
            scheduleFallbackFinish(
              Math.max(targetDurationMs, estimatedDurationMs) + 2500
            );
          })
          .catch(() => {
            if (cancelled) return;
            validAudioActive = false;
            revealNow(true);
            scheduleFallbackFinish(estimatedDurationMs);
          });
      };

      tryCandidate(0);
    },
    [clearSegmentVoiceTimers]
  );

  const handleTapToHearSegmentVoice = useCallback(() => {
    if (!activeSegmentVoice) return;
    playSegmentVoiceWithWordSync(
      activeSegmentVoice.audioUrl,
      activeSegmentVoice.fullText,
      activeSegmentVoice.messageId
    );
  }, [activeSegmentVoice, playSegmentVoiceWithWordSync]);

  // Synchronously unlocks the shared HTMLAudioElement inside a user click gesture
  // so playback succeeds after the 3-second loading delay.
  const unlockNextIntroAudioOnClick = useCallback((primarySrc: string) => {
    unlockSpeechSynthesis();
    try {
      if (!introAudioRef.current) {
        introAudioRef.current = new Audio();
      }
      const audio = introAudioRef.current;
      audio.onended = null;
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.pause();
      audio.src = primarySrc;
      audio.currentTime = 0;
      audio.preload = 'auto';
      audio.muted = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            audio.pause();
            audio.currentTime = 0;
            audio.muted = false;
          })
          .catch(() => {
            audio.muted = false;
          });
      } else {
        audio.muted = false;
      }
    } catch {
      // ignore unlock error; playing stage handles playback & fallback
    }
  }, []);

  const restartCareerIntro = useCallback(() => {
    stopIntroAudioAndTimers();
    setIntroVoice1WordsCount(0);
    setIntroVoice2WordsCount(0);
    setIntroVoice3WordsCount(0);
    setIntroVoice4WordsCount(0);
    setIntroAudioBlocked(false);
    setIntroStage('loading_1');
  }, [stopIntroAudioAndTimers]);

 // Trigger Career Voice Intro every time user enters Career chat (even after previous reports)
  const hasMountedCareerIntroRef = useRef(false);

  useEffect(() => {
    const firstMsgId = messages[0]?.id || '';
    const langChanged = prevLanguageRef.current !== language;
    const firstMsgChanged = prevFirstMsgIdRef.current !== firstMsgId;
    const becameFreshCareer = !prevFreshCareerRef.current && isFreshCareerSession;

    prevFreshCareerRef.current = isFreshCareerSession;
    prevFirstMsgIdRef.current = firstMsgId;
    prevLanguageRef.current = language;

    if (!isFreshCareerSession) {
      hasMountedCareerIntroRef.current = false;
      stopIntroAudioAndTimers();
      setIntroStage('completed');
      return;
    }

    if (!hasMountedCareerIntroRef.current || becameFreshCareer || (firstMsgChanged && !langChanged)) {
      hasMountedCareerIntroRef.current = true;
      restartCareerIntro();
    }
  }, [
    isFreshCareerSession,
    messages,
    language,
    restartCareerIntro,
    stopIntroAudioAndTimers,
  ]);

  // Stop the free voice introduction if a session is already paid.
  useEffect(() => {
    if (counselorMode === 'career' && isPaid && introStage !== 'completed') {
      stopIntroAudioAndTimers();
      setIntroStage('completed');
    }
  }, [counselorMode, isPaid, introStage, stopIntroAudioAndTimers]);

  // Install first-tap speechSynthesis unlock for mobile browsers
  useEffect(() => {
    installSpeechSynthesisUnlock();
  }, []);
  // Reset spoken milestone tracker when starting a fresh assessment
  useEffect(() => {
    if (!isPaid || careerAnsweredCount27 === 0) {
      spokenMilestoneKeysRef.current.clear();
    }
  }, [isPaid, careerAnsweredCount27]);

  // Speak custom 7-submit transition reaction reliably without double triggers
  useEffect(() => {
    if (
      counselorMode !== 'career' ||
      activeMilestoneSegment === null ||
      activeMilestoneSegment < 1 ||
      activeMilestoneSegment > 7
    ) {
      return;
    }

    const milestoneKey = `${activeSessionTransactionId || 'session'}:${activeMilestoneSegment}`;
    if (spokenMilestoneKeysRef.current.has(milestoneKey)) {
      return;
    }

    const rawPhrase = getCareerSubmitReactionPhrase(activeMilestoneSegment);
    const phrase = deduplicateVoiceText(rawPhrase);
    if (!phrase) return;

    spokenMilestoneKeysRef.current.add(milestoneKey);
    interruptSegmentVoice();
    cancelSpeechUtterance();

    const isEnglishPhrase =
      activeMilestoneSegment === 4 || activeMilestoneSegment === 5;
    const cancelUtterance = speakUtteranceWithFallback(phrase, {
      preferredOrder: isEnglishPhrase
        ? ['en-GB', 'en-US', 'ur-PK', 'ur-IN', 'hi-IN']
        : ['ur-PK', 'ur-IN', 'hi-IN', 'en-GB', 'en-US'],
      defaultLang: isEnglishPhrase ? 'en-GB' : 'ur-PK',
      rate: 0.98,
      pitch: 1.06,
      volume: 0.95,
    });

    return () => {
      cancelUtterance();
      cancelSpeechUtterance();
    };
  }, [
    counselorMode,
    activeMilestoneSegment,
    activeSessionTransactionId,
    interruptSegmentVoice,
  ]);

  // Unified Stage Timers & Isolated Per-Stage Word-by-Word Voice Playback Engine
  useEffect(() => {
    if (counselorMode !== 'career' || introStage === 'completed') {
      return;
    }

    if (introStage === 'loading_1') {
      stopIntroAudioAndTimers();
     // Exact 4-second delay every time user enters Career chat once logged in
      if (!isUserLoggedIn) {
        return () => clearIntroTimers();
      }
      stageTimerRef.current = window.setTimeout(() => {
        setIntroStage('playing_1');
      }, 4000);
      return () => clearIntroTimers();
    }

    if (introStage === 'loading_2') {
      clearIntroTimers();
      stageTimerRef.current = window.setTimeout(() => {
        setIntroStage('playing_2');
      }, 1800);
      return () => clearIntroTimers();
    }

    if (introStage === 'loading_3') {
      clearIntroTimers();
      stageTimerRef.current = window.setTimeout(() => {
        setIntroStage('playing_3');
      }, 1800);
      return () => clearIntroTimers();
    }

    if (introStage === 'loading_4') {
      clearIntroTimers();
      stageTimerRef.current = window.setTimeout(() => {
        setIntroStage('playing_4');
      }, 1800);
      return () => clearIntroTimers();
    }

    const step = CAREER_INTRO_STEPS[introStage];
    if (!step) return;

    // Strict single-playback lock for Career Intro MP3
    if (isPlaybackLocked()) {
      return () => clearIntroTimers();
    }
    if (!acquirePlaybackLock()) {
      return () => clearIntroTimers();
    }

    clearIntroTimers();
    cancelSpeechUtterance();

    const cleanStepText = deduplicateVoiceText(step.text);
    const words = cleanStepText.split(/\s+/);
    const setTargetWordCount =
      introStage === 'playing_1'
        ? setIntroVoice1WordsCount
        : introStage === 'playing_2'
        ? setIntroVoice2WordsCount
        : introStage === 'playing_3'
        ? setIntroVoice3WordsCount
        : setIntroVoice4WordsCount;

    // Strictly isolated per-stage completion flags (impossible to leak from prior voices)
    let stageWordsDone = false;
    let stageAudioDone = false;
    let cancelled = false;
    let validAudioActive = false;
    let hasStartedReveal = false;
    let startFallbackTimerId: number | null = null;
    let targetDurationMs = step.fallbackDurationMs;
    let startedAt = performance.now();

    setIntroAudioBlocked(false);
    setTargetWordCount(0);

    const clearStartFallback = () => {
      if (startFallbackTimerId !== null) {
        window.clearTimeout(startFallbackTimerId);
        startFallbackTimerId = null;
      }
    };

    const releaseLockAndFinish = () => {
      releasePlaybackLock();
      finishAudio();
    };

    const tryAdvanceStage = () => {
      if (cancelled) return;
      if (stageWordsDone && stageAudioDone) {
        manualAdvanceRef.current = null;
        setIntroStage(step.readyStage);
      }
    };

    const finishWords = () => {
      if (cancelled || stageWordsDone) return;
      stageWordsDone = true;
      setTargetWordCount(words.length);
      if (wordIntervalRef.current !== null) {
        window.clearInterval(wordIntervalRef.current);
        wordIntervalRef.current = null;
      }
      tryAdvanceStage();
    };

    const finishAudio = () => {
      if (cancelled || stageAudioDone) return;
      stageAudioDone = true;
      clearStartFallback();
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      releasePlaybackLock();
      tryAdvanceStage();
    };

    manualAdvanceRef.current = () => {
      stageAudioDone = false;
    };

    let audio = introAudioRef.current;
    if (!audio) {
      audio = new Audio();
      introAudioRef.current = audio;
    }

    const startReveal = (blocked = false) => {
      if (cancelled || hasStartedReveal) return;
      hasStartedReveal = true;
      clearStartFallback();
      startedAt = performance.now();
      setIntroAudioBlocked(blocked);
      setTargetWordCount(1);

      if (wordIntervalRef.current !== null) {
        window.clearInterval(wordIntervalRef.current);
      }
      // Smooth 50ms word-by-word reveal synced with real audio clock or fallback duration
      wordIntervalRef.current = window.setInterval(() => {
        if (cancelled) return;
        const hasValidAudioClock =
          validAudioActive &&
          audio !== null &&
          !audio.paused &&
          audio.currentTime > 0 &&
          Number.isFinite(audio.duration) &&
          audio.duration > 3;

        const elapsedMs = hasValidAudioClock
          ? audio.currentTime * 1000
          : performance.now() - startedAt;

        const effectiveSpanMs = hasValidAudioClock
          ? Math.max(3000, audio.duration * 1000 * 0.94)
          : Math.max(3000, targetDurationMs * 0.94);

        const progress = Math.min(1, elapsedMs / effectiveSpanMs);
        const nextCount = Math.max(
          1,
          Math.min(words.length, Math.ceil(progress * words.length))
        );
        setTargetWordCount(nextCount);

        if (nextCount >= words.length) {
          finishWords();
        }
      }, 50);
    };

    const scheduleFallbackCompletion = (remainingMs: number) => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      fallbackTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        finishWords();
        finishAudio();
      }, Math.max(500, remainingMs));
    };

    startFallbackTimerId = window.setTimeout(() => {
      if (cancelled || hasStartedReveal) return;
      validAudioActive = false;
      startReveal(true);
      scheduleFallbackCompletion(step.fallbackDurationMs);
    }, 3000);

    let sourceIndex = 0;

    const tryPlaySource = (idx: number) => {
      if (cancelled || !audio) return;
      const src = step.audioSources[idx];
      if (!src) {
        validAudioActive = false;
        startReveal(true);
        scheduleFallbackCompletion(step.fallbackDurationMs);
        return;
      }

      audio.onended = null;
      audio.onloadedmetadata = null;
      audio.onplaying = null;
      audio.onerror = null;
      audio.muted = false;
      audio.volume = 1;

      if (!audio.src || !audio.src.endsWith(src)) {
        audio.src = src;
        audio.load();
      } else if (Number.isFinite(audio.duration) && audio.duration > 3) {
        targetDurationMs = audio.duration * 1000;
        validAudioActive = true;
      }
      audio.currentTime = 0;
      audio.preload = 'auto';

      audio.onloadedmetadata = () => {
        if (cancelled || !audio) return;
        if (Number.isFinite(audio.duration) && audio.duration > 3) {
          targetDurationMs = audio.duration * 1000;
          validAudioActive = true;
        } else {
          validAudioActive = false;
        }
      };

      audio.onplaying = () => {
        if (cancelled) return;
        validAudioActive = true;
        startReveal(false);
      };

      audio.onended = () => {
        if (cancelled) return;
        if (!hasStartedReveal) {
          startReveal(false);
        }
        const elapsedSinceStart = performance.now() - startedAt;

        // Early-End Guard: if an empty/corrupt file ended in < minExpectedMs,
        // keep smooth word-by-word reveal running for the full duration.
        if (elapsedSinceStart < step.minExpectedMs) {
          validAudioActive = false;
          setIntroAudioBlocked(true);
          scheduleFallbackCompletion(step.fallbackDurationMs - elapsedSinceStart);
          return;
        }

        finishWords();
        finishAudio();
      };

      audio.onerror = () => {
        if (cancelled) return;
        sourceIndex += 1;
        if (sourceIndex < step.audioSources.length) {
          tryPlaySource(sourceIndex);
        } else {
          validAudioActive = false;
          startReveal(true);
          scheduleFallbackCompletion(step.fallbackDurationMs);
        }
      };

      audio
        .play()
        .then(() => {
          if (cancelled) {
            releasePlaybackLock();
            return;
          }
          if (
            audio &&
            (!Number.isFinite(audio.duration) || audio.duration > 3 || audio.readyState < 1)
          ) {
            validAudioActive = true;
            setIntroAudioBlocked(false);
            if (!audio.paused && audio.currentTime > 0) {
              startReveal(false);
            }
          }
          // Safety timer in case browser skips 'ended'
          stageTimerRef.current = window.setTimeout(() => {
            if (cancelled) return;
            if (!hasStartedReveal) {
              startReveal(true);
            }
            finishWords();
            finishAudio();
          }, Math.max(targetDurationMs, step.fallbackDurationMs) + 2500);
        })
        .catch(() => {
          if (cancelled) {
            releasePlaybackLock();
            return;
          }
          validAudioActive = false;
          startReveal(true);
          scheduleFallbackCompletion(step.fallbackDurationMs);
        });
    };

    tryPlaySource(0);

    return () => {
      cancelled = true;
      clearStartFallback();
      manualAdvanceRef.current = null;
      clearIntroTimers();
      if (audio) {
        audio.onended = null;
        audio.onloadedmetadata = null;
        audio.onplaying = null;
        audio.onerror = null;
        try {
          audio.pause();
        } catch {
          // ignore pause error
        }
      }
      releasePlaybackLock();
    };
  }, [counselorMode, introStage, clearIntroTimers, stopIntroAudioAndTimers]);

  // Cleanup audio and timers on unmount
  useEffect(() => {
    return () => {
      stopIntroAudioAndTimers();
      interruptSegmentVoice();
    };
  }, [stopIntroAudioAndTimers, interruptSegmentVoice]);

  // ---------------------------------------------------------------------
  // Idea Check intro engine (word-by-word reveal synced to the voice)
  // ---------------------------------------------------------------------
  const clearIdeaTimers = useCallback(() => {
    if (ideaWordIntervalRef.current !== null) {
      window.clearInterval(ideaWordIntervalRef.current);
      ideaWordIntervalRef.current = null;
    }
    if (ideaSafetyTimerRef.current !== null) {
      window.clearTimeout(ideaSafetyTimerRef.current);
      ideaSafetyTimerRef.current = null;
    }
    if (ideaLoadingTimerRef.current !== null) {
      window.clearTimeout(ideaLoadingTimerRef.current);
      ideaLoadingTimerRef.current = null;
    }
  }, []);

  const stopIdeaIntroPlayback = useCallback(() => {
    ideaPlayTokenRef.current += 1;
    clearIdeaTimers();
    stopIdeaIntroAudio();
    setIdeaSpeaking(false);
    setIdeaStageLoading(false);
    releasePlaybackLock();
  }, [clearIdeaTimers]);

  // Starts (or restarts) one Idea intro stage. When called from a click handler the
  // audio.play() call below runs synchronously inside the user gesture.
  const runIdeaStage = useCallback(
    (step: 1 | 2 | 3 | 4) => {
      // Strict single-playback lock for Idea Intro MP3
      if (isPlaybackLocked()) {
        return;
      }
      if (!acquirePlaybackLock()) {
        return;
      }

      cancelSpeechUtterance();
      const token = ++ideaPlayTokenRef.current;
      const epoch = ++ideaAudioEpoch;
      clearIdeaTimers();
      const cfg = IDEA_INTRO_STEPS[step - 1];
      const cleanIdeaText = deduplicateVoiceText(cfg.text);
      const words = cleanIdeaText.split(/\s+/);
      const audio = getIdeaIntroAudio();
      let revealStartedAt = performance.now();
      let hasStartedReveal = false;
      let startFallbackTimer: number | null = null;
      const isCurrent = () => ideaPlayTokenRef.current === token;

      setIdeaAudioBlocked(false);
      setIdeaSpeaking(false);
      setIdeaStageLoading(true); // Keep loading visible until audio actually starts playing
      setIdeaWordCounts((prev) => prev.map((c, i) => (i === step - 1 ? 0 : c)));
      setIdeaStepFinished((prev) => prev.map((f, i) => (i === step - 1 ? false : f)));

      const setCount = (count: number) => {
        setIdeaWordCounts((prev) =>
          prev[step - 1] === count ? prev : prev.map((c, i) => (i === step - 1 ? count : c))
        );
      };

      const clearStartFallback = () => {
        if (startFallbackTimer !== null) {
          window.clearTimeout(startFallbackTimer);
          startFallbackTimer = null;
        }
      };

      const releaseLockAndFinish = () => {
        releasePlaybackLock();
        finish();
      };

      const finish = () => {
        if (!isCurrent()) return;
        clearStartFallback();
        clearIdeaTimers();
        audio.onplaying = null;
        setCount(words.length);
        setIdeaStageLoading(false);
        setIdeaStepFinished((prev) => prev.map((f, i) => (i === step - 1 ? true : f)));
        setIdeaSpeaking(false);
        releasePlaybackLock();
      };

      const startInterval = () => {
        if (ideaWordIntervalRef.current !== null) {
          window.clearInterval(ideaWordIntervalRef.current);
        }
        ideaWordIntervalRef.current = window.setInterval(() => {
          if (!isCurrent()) return;
          const dur = audio.duration;
          const audioClockValid =
            !audio.paused &&
            audio.currentTime > 0 &&
            Number.isFinite(dur) &&
            dur > 3;
          const elapsedMs = audioClockValid
            ? audio.currentTime * 1000
            : performance.now() - revealStartedAt;
          const spanMs = audioClockValid
            ? Math.max(3000, dur * 1000 * 0.94)
            : Math.max(3000, cfg.fallbackDurationMs * 0.94);
          const progress = Math.min(1, elapsedMs / spanMs);
          setCount(Math.max(1, Math.min(words.length, Math.ceil(progress * words.length))));
        }, 50);
      };

      const scheduleSafetyFinish = (ms: number) => {
        if (ideaSafetyTimerRef.current !== null) {
          window.clearTimeout(ideaSafetyTimerRef.current);
        }
        ideaSafetyTimerRef.current = window.setTimeout(finish, Math.max(1500, ms));
      };

      const startReveal = (blocked = false) => {
        if (!isCurrent() || hasStartedReveal) return;
        hasStartedReveal = true;
        clearStartFallback();
        revealStartedAt = performance.now();
        setIdeaStageLoading(false);
        setIdeaAudioBlocked(blocked);
        setIdeaSpeaking(!blocked);
        setCount(1);
        startInterval();
      };

      let currentIdx = -1;
      const playSource = (idx: number) => {
        if (!isCurrent()) return;
        const src = cfg.audioSources[idx];
        if (!src) {
          // Every source failed: reveal the text on a timer and move on silently.
          startReveal(false);
          scheduleSafetyFinish(cfg.fallbackDurationMs);
          return;
        }
        currentIdx = idx;
        const fail = () => {
          if (currentIdx !== idx || !isCurrent()) return;
          playSource(idx + 1);
        };
        const alreadyPlayingThis =
          !audio.paused && audio.currentTime > 0 && audio.src.endsWith(src);

        audio.onplaying = () => {
          if (currentIdx !== idx || !isCurrent()) return;
          startReveal(false);
        };
        audio.onended = finish;
        audio.onerror = fail;
        audio.muted = false;
        audio.volume = 1;
        if (!alreadyPlayingThis) {
          if (!audio.src.endsWith(src)) {
            audio.src = src;
          }
          audio.currentTime = 0;
        }
        let playPromise: Promise<void> | undefined;
        try {
          playPromise = audio.play();
        } catch {
          releasePlaybackLock();
          fail();
          return;
        }
        if (!playPromise || typeof playPromise.then !== 'function') {
          startReveal(false);
          releasePlaybackLock();
          return;
        }
        playPromise
          .then(() => {
            if (!isCurrent() || currentIdx !== idx) {
              releasePlaybackLock();
              return;
            }
            if (!audio.paused && audio.currentTime > 0) {
              startReveal(false);
            }
            const d = audio.duration;
            scheduleSafetyFinish(
              (Number.isFinite(d) && d > 0 ? d * 1000 : cfg.fallbackDurationMs) + 2500
            );
          })
          .catch((err: unknown) => {
            if (!isCurrent() || currentIdx !== idx) {
              releasePlaybackLock();
              return;
            }
            const name = (err as { name?: string } | null)?.name;
            if (name === 'NotAllowedError') {
              // Autoplay blocked (direct URL landing): show "Tap to Hear Voice",
              // reveal the text on the timer meanwhile.
              startReveal(true);
              scheduleSafetyFinish(cfg.fallbackDurationMs + 2500);
            } else if (name !== 'AbortError') {
              fail();
            }
          });
      };

      // Synchronous autoplay unlock: prime the audio element NOW (this runs inside the
      // user's click when triggered from Start/Next/entry), so delayed playback works cleanly.
      try {
        audio.onended = null;
        audio.onplaying = null;
        audio.onerror = null;
        audio.pause();
        audio.src = cfg.audioSources[0];
        audio.preload = 'auto';
        audio.muted = true;
        audio.load();
        const primePromise = audio.play();
        if (primePromise && typeof primePromise.then === 'function') {
          primePromise
            .then(() => {
              if (isCurrent() && epoch === ideaAudioEpoch && audio.muted) {
                audio.pause();
                audio.currentTime = 0;
                audio.muted = false;
              }
            })
            .catch(() => {
              if (isCurrent() && epoch === ideaAudioEpoch) audio.muted = false;
            });
        } else {
          audio.muted = false;
        }
      } catch {
        // priming is best-effort; the voice phase falls back to "Tap to Hear Voice"
      }

      // 3000ms safety fallback if browser blocks autoplay before onplaying fires
      startFallbackTimer = window.setTimeout(() => {
        if (!isCurrent() || hasStartedReveal) return;
        startReveal(true);
        scheduleSafetyFinish(cfg.fallbackDurationMs + 2500);
      }, 3000);

      // Keep loading visible while audio buffers; start playback smoothly
      ideaLoadingTimerRef.current = window.setTimeout(() => {
        ideaLoadingTimerRef.current = null;
        if (!isCurrent()) return;
        playSource(0);
      }, 1400);
    },
    [clearIdeaTimers]
  );

  const handleIdeaNext = () => {
    if (typeof ideaIntroStep !== 'number' || ideaIntroStep >= 4) return;
    const cur = ideaIntroStep;
    const next = (cur + 1) as 2 | 3 | 4;
    // Snap the current bubble to 100% and silence it; runIdeaStage below
    // synchronously starts the next mp3 inside this very click.
    setIdeaWordCounts((prev) =>
      prev.map((c, i) =>
        i === cur - 1 ? IDEA_INTRO_STEPS[cur - 1].text.split(/\s+/).length : c
      )
    );
    setIdeaStepFinished((prev) => prev.map((f, i) => (i === cur - 1 ? true : f)));
    setIdeaIntroStep(next);
    runIdeaStage(next);
  };

  const handleIdeaPlanCta = () => {
    stopIdeaIntroPlayback();
    setIdeaWordCounts((prev) =>
      prev.map((c, i) => (i === 3 ? IDEA_INTRO_STEPS[3].text.split(/\s+/).length : c))
    );
    setIdeaStepFinished((prev) => prev.map((f, i) => (i === 3 ? true : f)));
    setIdeaAudioBlocked(false);
    setIdeaIntroStep('completed');
  };

  const handleTapToHearIdeaVoice = () => {
    if (typeof ideaIntroStep !== 'number') return;
    runIdeaStage(ideaIntroStep);
  };

  // Reset to Stage 1 whenever a fresh Idea Check opens (from anywhere in the app),
  // leave the intro as soon as the session is paid / not fresh / not Idea mode.
  useEffect(() => {
    return () => {
      prevIdeaFreshRef.current = false;
      prevIdeaFirstMsgIdRef.current = '';
      ideaPlayTokenRef.current += 1;
      clearIdeaTimers();
      stopIdeaIntroAudio();
      releasePlaybackLock();
    };
  }, [clearIdeaTimers]);

  const ideaFirstMsgId = messages[0]?.id || '';
  useEffect(() => {
    const wasFresh = prevIdeaFreshRef.current;
    const prevFirstId = prevIdeaFirstMsgIdRef.current;
    prevIdeaFreshRef.current = isFreshIdeaSession;
    prevIdeaFirstMsgIdRef.current = ideaFirstMsgId;

    if (!isFreshIdeaSession) {
      if (ideaIntroStep !== 'completed') {
        stopIdeaIntroPlayback();
        setIdeaAudioBlocked(false);
        setIdeaIntroStep('completed');
      }
      return;
    }

    if (!wasFresh || prevFirstId !== ideaFirstMsgId) {
      // Entering Idea Check: silence Career audio, reset to Intro Stage 1.
      stopIntroAudioAndTimers();
      interruptSegmentVoice();
      setIdeaWordCounts([0, 0, 0, 0]);
      setIdeaStepFinished([false, false, false, false]);
      setIdeaIntroStep(1);
      runIdeaStage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFreshIdeaSession, ideaFirstMsgId]);

  // Keep the newest Idea intro bubble in view.
  useEffect(() => {
    if (!isIdeaIntroActive) return;
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [isIdeaIntroActive, ideaIntroStep]);

  const handleTapToHearIntroVoice = () => {
    const step = CAREER_INTRO_STEPS[introStage];
    if (!step) return;

    if (!introAudioRef.current) {
      introAudioRef.current = new Audio();
    }
    const audio = introAudioRef.current;

    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }

    manualAdvanceRef.current?.();
    setIntroAudioBlocked(false);

    const tryManualSource = (idx: number) => {
      const src = step.audioSources[idx];
      if (!src) {
        setIntroStage(step.readyStage);
        return;
      }
      audio.muted = false;
      audio.volume = 1;
      audio.src = src;
      audio.currentTime = 0;
      audio.onended = () => {
        setIntroStage(step.readyStage);
      };
      audio.onerror = () => {
        tryManualSource(idx + 1);
      };
      audio
        .play()
        .then(() => {
          stageTimerRef.current = window.setTimeout(() => {
            setIntroStage(step.readyStage);
          }, step.fallbackDurationMs + 2500);
        })
        .catch(() => {
          tryManualSource(idx + 1);
        });
    };

    tryManualSource(0);
  };

  // Auto-trigger synchronized segment voice intro when a Career or Idea Submit message arrives with voiceAudioUrl
  useEffect(() => {
    if (
      (isIdea
        ? isIdeaIntroActive || isIdeaBusy
        : isCareerIntroActive || isCareerBusy) ||
      !isPaid ||
      isComplete
    ) {
      return;
    }
    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || lastMsg.sender !== 'ai' || !lastMsg.voiceAudioUrl) {
      return;
    }
    if (completedSegmentVoiceIdsRef.current.has(lastMsg.id)) {
      return;
    }
    if (activeSegmentVoice?.messageId === lastMsg.id) {
      return;
    }
    completedSegmentVoiceIdsRef.current.add(lastMsg.id);
    const voiceScriptText = deduplicateVoiceText(
      !isIdea && lastMsg.careerSubmitIntroNumber
        ? getCareerSubmitOpeningText(lastMsg.careerSubmitIntroNumber, 'roman')
        : !isIdea && lastMsg.careerQuestionId27
        ? getCareerQuestion27(lastMsg.careerQuestionId27)?.prompt.roman ||
          lastMsg.text
        : lastMsg.text
    );
    playSegmentVoiceWithWordSync(
      lastMsg.voiceAudioUrl,
      voiceScriptText,
      lastMsg.id
    );
  }, [
    isIdea,
    isIdeaIntroActive,
    isIdeaBusy,
    isCareerIntroActive,
    isCareerBusy,
    isPaid,
    isComplete,
    messages,
    activeSegmentVoice?.messageId,
    playSegmentVoiceWithWordSync,
  ]);

  // Interrupt active segment voice cleanly if messages reset or session switches
  useEffect(() => {
    if (!activeSegmentVoice) return;
    const stillPresent = messages.some(
      (m) => m.id === activeSegmentVoice.messageId
    );
    if (!stillPresent || (isIdea && isIdeaIntroActive) || isComplete) {
      interruptSegmentVoice();
    }
  }, [
    messages,
    isIdea,
    isIdeaIntroActive,
    isComplete,
    activeSegmentVoice,
    interruptSegmentVoice,
  ]);

  // Reset Idea multi-select state when question or mode changes, and animate 4s Idea milestone bar
  useEffect(() => {
    setIdeaMultiSelected([]);
  }, [counselorMode, currentQuestionIndex]);

  useEffect(() => {
    if (ideaMilestoneStep === null) {
      setIdeaMilestonePct(0);
      return;
    }
    const startPct = Math.max(4, (ideaMilestoneStep - 1) * 20);
    const endPct = ideaMilestoneStep * 20;
    setIdeaMilestonePct(startPct);
    const t = window.setTimeout(() => setIdeaMilestonePct(endPct), 180);
    return () => window.clearTimeout(t);
  }, [ideaMilestoneStep]);

  // Animate 4-second Unlock & Milestone Progress Poll smoothly (7 Submits)
  useEffect(() => {
    if (activeMilestoneSegment === null) {
      setMilestonePollPct(0);
      return;
    }
    if (activeMilestoneSegment === 0) {
      setMilestonePollPct(15);
      const t1 = window.setTimeout(() => setMilestonePollPct(65), 400);
      const t2 = window.setTimeout(() => setMilestonePollPct(100), 1900);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
    const seg = Math.min(Math.max(activeMilestoneSegment, 1), 7);
    const startPct = Math.max(4, Math.round(((seg - 1) / 7) * 100));
    const endPct = Math.round((seg / 7) * 100);
    setMilestonePollPct(startPct);
    const t1 = window.setTimeout(() => setMilestonePollPct(endPct), 300);
    return () => {
      window.clearTimeout(t1);
    };
  }, [activeMilestoneSegment]);

  // Reset decision-speed timestamp whenever an active paid Career (Q01–Q27) or Idea question is revealed
  useEffect(() => {
    if (
      isPaid &&
      !isComplete &&
      ((!isIdea &&
        !isCareerBusy &&
        !isCareerIntroActive &&
        !isCareerVoicePlaying &&
        Boolean(activeCareerSlot?.question.id)) ||
        (isIdea &&
          !isIdeaBusy &&
          !isIdeaIntroActive &&
          !isIdeaVoicePendingOrPlaying))
    ) {
      questionShownAtRef.current = Date.now();
    }
  }, [
    isIdea,
    isPaid,
    isComplete,
    isCareerBusy,
    isIdeaBusy,
    isCareerIntroActive,
    isIdeaIntroActive,
    isCareerVoicePlaying,
    isIdeaVoicePendingOrPlaying,
    activeCareerSlot?.question.id,
    careerAnsweredCount27,
    currentQuestionIndex,
  ]);

  // Reset custom Other-mode ring, inline Other field & guardrail whenever question advances
  useEffect(() => {
    setIsOtherModeFocused(false);
    setInlineOtherQuestionId(null);
    setInlineOtherText('');
    setTrollGuardError(null);
  }, [
    activeQuestion?.id,
    activeCareerSlot?.question.id,
    careerAnsweredCount27,
    currentQuestionIndex,
  ]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    if (
      !isCareerIntroActive &&
      !isIdeaIntroActive &&
      answeredCount === 0 &&
      careerAnsweredCount27 === 0 &&
      messages.length <= 2 &&
      !effectiveIsTyping &&
      activeMilestoneSegment === null &&
      ideaMilestoneStep === null &&
      !isWaitingForPaywall &&
      !isComplete
    ) {
      container.scrollTop = 0;
      return;
    }

    container.scrollTo({
      top: container.scrollHeight,
      behavior: 'smooth',
    });
  }, [
    messages,
    answeredCount,
    careerAnsweredCount27,
    effectiveIsTyping,
    activeMilestoneSegment,
    ideaMilestoneStep,
    isWaitingForPaywall,
    isComplete,
    isCareerIntroActive,
    isIdeaIntroActive,
    introStage,
    introVoice1WordsCount,
    introVoice2WordsCount,
    introVoice3WordsCount,
    introVoice4WordsCount,
    activeSegmentVoice?.visibleWords,
  ]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore cleanup error
        }
      }
    };
  }, []);

  const updateChipScrollState = useCallback(() => {
    const el = chipsScrollRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScroll - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const el = chipsScrollRef.current;
    if (el) {
      el.scrollTo({ left: 0 });
    }
    const raf = window.requestAnimationFrame(() => updateChipScrollState());
    window.addEventListener('resize', updateChipScrollState);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateChipScrollState);
    };
  }, [activeQuestion?.id, updateChipScrollState]);

  const scrollChipsBy = (delta: number) => {
    const el = chipsScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const showToast = (msg: string) => {
    setVoiceToast(msg);
    window.setTimeout(() => setVoiceToast(null), 4000);
  };

  const handleToggleVoice = () => {
    if (isWaitingForPaywall || isComplete || isWorkspaceBusy) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    if (activeQuestion) {
      void telemetryStore.recordVoiceMicUsed(activeQuestion.number, language);
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    const hasChips = Boolean(activeQuestion?.chips && activeQuestion.chips.length > 0);

    if (!SpeechRec) {
      showToast(
        language === 'roman'
          ? hasChips
            ? 'Aapka browser voice input support nahi karta — neeche chip tap karein ya type karein.'
            : 'Aapka browser voice input support nahi karta — neeche apna jawab type karein.'
          : hasChips
          ? 'Voice recognition is unavailable in this browser — please type or tap a quick reply.'
          : 'Voice recognition is unavailable in this browser — please type your answer below.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = language === 'roman' ? 'ur-PK' : 'en-US';
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInputValue((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setUsedVoiceForCurrent(true);
        }
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
        showToast(
          language === 'roman'
            ? hasChips
              ? 'Mic permission block hai ya awaz saaf nahi aayi — type karein ya quick chip chunein.'
              : 'Mic permission block hai ya awaz saaf nahi aayi — barah-e-karam type karein.'
            : hasChips
            ? 'Microphone permission was blocked or audio was unclear — type or select an option.'
            : 'Microphone permission was blocked or audio was unclear — please type your answer.'
        );
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      showToast(
        language === 'roman'
          ? 'Mic start nahi ho saka — barah-e-karam type karein.'
          : 'Could not start microphone — please type your answer.'
      );
    }
  };

  const handleSend = (
    textToSubmit?: string,
    methodOverride?: InputMethod,
    meta?: AnswerSubmissionMeta
  ) => {
    unlockSpeechSynthesis();
    const trimmed = sanitizeTextInput(textToSubmit ?? inputValue);
    if (!trimmed || isWaitingForPaywall || isComplete || isWorkspaceBusy) return;

    if (
      !isIdea &&
      isPaid &&
      activeCareerSlot &&
      CAREER_OPEN_ENDED_TEXT_IDS.has(activeCareerSlot.question.id) &&
      !meta?.selectedKey &&
      !validateCareerOpenEndedInput(trimmed)
    ) {
      setTrollGuardError(
        language === 'roman'
          ? 'Sahi aur mufeed career blueprint ke liye barah-e-karam apna jawab kam az kam ek mukammal jumlay mein likhein.'
          : 'For an accurate and useful career blueprint, please write your answer in at least one complete sentence.'
      );
      return;
    }

    setTrollGuardError(null);
    interruptSegmentVoice();
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop error
      }
      setIsListening(false);
    }
    const method: InputMethod =
      methodOverride || (usedVoiceForCurrent ? 'Voice Mic' : 'Typed');
    const computedElapsed =
      meta?.responseTimeSeconds ??
      ((!isIdea && isPaid) || (isIdea && isPaid)
        ? Number(
            Math.max(
              0.1,
              (Date.now() - questionShownAtRef.current) / 1000
            ).toFixed(1)
          )
        : undefined);
    const sanitizedTextResponse = meta?.textResponse
      ? sanitizeTextInput(meta.textResponse)
      : undefined;
    const enrichedMeta: AnswerSubmissionMeta | undefined =
      meta || computedElapsed !== undefined
        ? {
            ...meta,
            ...(sanitizedTextResponse ? { textResponse: sanitizedTextResponse } : {}),
            ...(computedElapsed !== undefined
              ? { responseTimeSeconds: computedElapsed }
              : {}),
          }
        : undefined;
    setInputValue('');
    setUsedVoiceForCurrent(false);
    setIsOtherModeFocused(false);
    onSubmitAnswer(trimmed, method, enrichedMeta);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(undefined, usedVoiceForCurrent ? 'Voice Mic' : 'Typed');
  };

  return (
    <section className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-4">
      {/* Mobile Compact Dossier Progress Pill */}
      <div className="mb-3 flex lg:hidden items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/30 bg-[#0C0B14]/95 px-3.5 py-2.5 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs font-bold text-[#FEF08A]">
            {progressPercent}%
          </span>
          <span className="text-xs font-medium text-[#F8FAFC]">
            {copy.progressLabel}: {answeredCount}/{questionPool.length}
          </span>
        </div>
        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#8B5CF6] to-[#10B981] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-5 sm:gap-6 lg:grid lg:grid-cols-12 lg:items-stretch">
        {/* MAIN CHAT WORKSPACE (68% -> 8 cols, Equal Height with Live Dossier) */}
        <div className="beam-prism-8 beam-thick beam-slow sv-surface-card flex h-[560px] w-full min-w-0 lg:h-[560px] flex-col overflow-hidden rounded-2xl bg-[#050508] shadow-[0_24px_60px_rgba(0,0,0,0.85)] lg:col-span-8">
          {/* Chat Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0C0B14]/95 px-3.5 py-2.5 sm:px-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#F59E0B]/60 shadow-[0_0_20px_rgba(245,158,11,0.28)]">
                <img
                  src={fatimaHeaderAvatar}
                  alt={copy.counselorName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h1 className="truncate font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                  {copy.counselorName}
                </h1>
                <div className="flex items-center gap-2 text-[11px] text-[#CBD5E1]">
                  <span className="text-[#10B981] font-medium">â— {copy.statusLive}</span>
                  <span aria-hidden="true">Â·</span>
                  <span className="truncate">
                    {isIdea
                      ? 'Idea Validator'
                      : isPaid
                      ? '7-Submit Career Discovery'
                      : 'Fatima Zara Voice Intro'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Compact Inline Mode Switcher */}
              <div className="flex items-center rounded-lg border border-white/[0.12] bg-[#050508]/95 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    interruptSegmentVoice();
                    stopIdeaIntroPlayback();
                    onSelectMode('career');
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                    counselorMode === 'career'
                      ? 'bg-gradient-to-r from-[#FEF08A] via-[#F59E0B] to-[#D97706] text-[#050508] font-bold shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  <Briefcase className="h-3 w-3" />
                  <span className="hidden sm:inline">Career</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    interruptSegmentVoice();
                    stopIntroAudioAndTimers();
                    if (counselorMode !== 'idea') {
                      primeIdeaIntroAudio();
                    }
                    onSelectMode('idea');
                  }}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors ${
                    counselorMode === 'idea'
                      ? 'bg-gradient-to-r from-[#10B981] to-[#F59E0B] text-[#050508] font-bold shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                      : 'text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  <Lightbulb className="h-3 w-3" />
                  <span className="hidden sm:inline">Idea Check</span>
                </button>
              </div>

              {onOpenVault && (
                <button
                  type="button"
                  onClick={() => {
                    stopIntroAudioAndTimers();
                    interruptSegmentVoice();
                    stopIdeaIntroPlayback();
                    if (
                      (introStage === 'loading_1' || introStage === 'playing_1') &&
                      CAREER_INTRO_STEPS.playing_1
                    ) {
                      setIntroVoice1WordsCount(
                        CAREER_INTRO_STEPS.playing_1.text.split(/\s+/).length
                      );
                      setIntroStage('ready_start');
                    } else if (
                      (introStage === 'loading_2' || introStage === 'playing_2') &&
                      CAREER_INTRO_STEPS.playing_2
                    ) {
                      setIntroVoice2WordsCount(
                        CAREER_INTRO_STEPS.playing_2.text.split(/\s+/).length
                      );
                      setIntroStage('ready_next_1');
                    } else if (
                      (introStage === 'loading_3' || introStage === 'playing_3') &&
                      CAREER_INTRO_STEPS.playing_3
                    ) {
                      setIntroVoice3WordsCount(
                        CAREER_INTRO_STEPS.playing_3.text.split(/\s+/).length
                      );
                      setIntroStage('ready_next_2');
                    } else if (
                      (introStage === 'loading_4' || introStage === 'playing_4') &&
                      CAREER_INTRO_STEPS.playing_4
                    ) {
                      setIntroVoice4WordsCount(
                        CAREER_INTRO_STEPS.playing_4.text.split(/\s+/).length
                      );
                      setIntroStage('ready_plan');
                    }
                    onOpenVault();
                  }}
                  title={language === 'roman' ? 'Saved Reports Vault' : 'My Vault'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/45 bg-[#10B981]/12 px-2.5 py-1.5 text-xs font-semibold text-[#6EE7B7] hover:bg-[#10B981]/22 transition-colors shrink-0"
                >
                  <FolderLock className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">My Vault</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setPendingNewCheckMode(counselorMode)}
                title={language === 'roman' ? 'Naya Checkup Shuru Karein' : 'New Session'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/30 bg-[#050508]/90 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#F59E0B]/70 hover:text-[#FEF08A] transition-colors shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden md:inline">New Check</span>
              </button>
            </div>
          </div>

          {/* Mobile-Only Sleek Deal Context Pill (Career Mode Only) */}
          {!isIdea && selectedDealContext && (
            <div className="flex lg:hidden items-center justify-between gap-2 border-b border-white/[0.06] bg-[#050508]/95 px-3.5 py-1.5 text-[11px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="h-3 w-3 shrink-0 text-[#F59E0B]" />
                <span className="truncate font-semibold text-[#F8FAFC]">
                  Selected Interest:{' '}
                  <span className="text-[#6EE7B7]">
                    {(() => {
                      const d = SMART_LEARNING_DEALS.find(
                        (item) => item.id === selectedDealContext.dealId
                      );
                      const numLabel = d ? `Deal ${d.dealNumber}` : 'Deal';
                      return selectedDealContext.isFullDeal
                        ? `Full ${numLabel}`
                        : numLabel;
                    })()}
                  </span>
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10px] font-bold text-[#FEF08A]">
                {selectedDealContext.isFullDeal
                  ? `${selectedDealContext.selectedCourses.length} Courses`
                  : `${selectedDealContext.selectedCourses.length} Custom`}
              </span>
            </div>
          )}

          {/* Inner Chat Messages Viewport: Full-bleed Seamless Hologram Stage + Left-only Frosted Bubbles */}
          <div className="relative flex-1 min-h-0 overflow-hidden bg-[#050508]">
            {/* Full-height hologram stage: absolute inset-0, 100% width & height */}
            <FatimaHologramCanvas
              isActive={
                effectiveIsTyping ||
                activeMilestoneSegment !== null ||
                ideaMilestoneStep !== null ||
                isListening ||
                Boolean(activeSegmentVoice?.isPlaying) ||
                (isIdeaIntroActive && (ideaSpeaking || ideaStageLoading)) ||
                introStage === 'loading_1' ||
                introStage === 'playing_1' ||
                introStage === 'loading_2' ||
                introStage === 'playing_2' ||
                introStage === 'loading_3' ||
                introStage === 'playing_3' ||
                introStage === 'loading_4' ||
                introStage === 'playing_4'
              }
              micActive={isListening}
              pulseTrigger={
                messages.length +
                (activeMilestoneSegment !== null ? 10 : 0) +
                (ideaMilestoneStep !== null ? 10 : 0) +
                (activeSegmentVoice?.visibleWords ?? 0) +
                (isIdeaIntroActive && ideaSpeaking
                  ? ideaWordCounts[ideaStepNum - 1] ?? 0
                  : 0) +
                (introStage === 'playing_1'
                  ? introVoice1WordsCount
                  : introStage === 'playing_2'
                  ? introVoice2WordsCount
                  : introStage === 'playing_3'
                  ? introVoice3WordsCount
                  : introStage === 'playing_4'
                  ? introVoice4WordsCount
                  : 0)
              }
            />

            {/* Subtle left-side readability vignette keeping right hologram clear */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#050508]/45 via-[#050508]/12 to-transparent"
            />

            {/* Scrollable Messages Stream (Left Side Only: max-w-[52%], hidden scrollbar, clean pt-4) */}
            <div
              ref={messagesContainerRef}
              className="no-scrollbar relative z-20 flex h-full flex-col overflow-y-auto px-4 pt-4 pb-3 sm:px-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
            >
              <div className="space-y-3 shrink-0">
                {isCareerIntroActive ? (
                  <>
                    {(introStage === 'loading_1' ||
                      (introStage === 'playing_1' && introVoice1WordsCount === 0)) && (
                      <div className="relative z-20 max-w-[52%] min-w-[220px] rounded-2xl rounded-bl-sm border border-[#2563EB]/45 bg-[#0C0B14]/88 backdrop-blur-md px-4 py-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                            <span className="h-2.5 w-1 rounded-full bg-[#2563EB] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                            <span className="h-3.5 w-1 rounded-full bg-[#38BDF8] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#FEF08A] animate-pulse" />
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-[#F8FAFC]">
                            Fatima Zara AI is loading...
                          </span>
                        </div>
                        {introStage === 'playing_1' && introAudioBlocked && (
                          <button
                            type="button"
                            onClick={handleTapToHearIntroVoice}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                          >
                            <span>ðŸ”Š Tap to Hear Voice</span>
                          </button>
                        )}
                      </div>
                    )}

                    {introStage !== 'loading_1' &&
                      !(introStage === 'playing_1' && introVoice1WordsCount === 0) &&
                      CAREER_INTRO_STEPS.playing_1 && (
                        <div className="relative z-20 flex items-end gap-2.5 justify-start">
                          <img
                            src={fatimaMessageAvatar}
                            alt="Fatima Zara AI"
                            referrerPolicy="no-referrer"
                            className="hidden sm:block h-8 w-8 shrink-0 rounded-full border border-[#F59E0B]/55 object-cover shadow-[0_0_14px_rgba(245,158,11,0.3)]"
                          />
                          <div className="relative z-20 max-w-[52%] min-w-[210px] rounded-2xl rounded-bl-sm border border-[#8B5CF6]/40 bg-[#0C0B14]/80 backdrop-blur-md py-2.5 px-3.5 text-sm leading-relaxed text-[#F8FAFC] shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                            <p className="whitespace-pre-line text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              {deduplicateVoiceText(CAREER_INTRO_STEPS.playing_1.text)
                                .split(/\s+/)
                                .slice(
                                  0,
                                  introStage === 'playing_1'
                                    ? Math.max(1, introVoice1WordsCount)
                                    : deduplicateVoiceText(CAREER_INTRO_STEPS.playing_1.text).split(/\s+/).length
                                )
                                .join(' ')}
                            </p>
                            {introStage === 'playing_1' && introAudioBlocked && (
                              <button
                                type="button"
                                onClick={handleTapToHearIntroVoice}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                              >
                                <span>ðŸ”Š Tap to Hear Voice</span>
                              </button>
                            )}
                            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-[#FEF08A]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              <span>Fatima Zara</span>
                              <span>
                                {introStage === 'playing_1' ? 'Speaking...' : 'Voice Intro'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                    {(introStage === 'loading_2' ||
                      (introStage === 'playing_2' && introVoice2WordsCount === 0)) && (
                      <div className="relative z-20 max-w-[52%] min-w-[220px] rounded-2xl rounded-bl-sm border border-[#2563EB]/45 bg-[#0C0B14]/88 backdrop-blur-md px-4 py-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                            <span className="h-2.5 w-1 rounded-full bg-[#2563EB] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                            <span className="h-3.5 w-1 rounded-full bg-[#38BDF8] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#FEF08A] animate-pulse" />
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-[#F8FAFC]">
                            Fatima Zara AI is loading...
                          </span>
                        </div>
                        {introStage === 'playing_2' && introAudioBlocked && (
                          <button
                            type="button"
                            onClick={handleTapToHearIntroVoice}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                          >
                            <span>ðŸ”Š Tap to Hear Voice</span>
                          </button>
                        )}
                      </div>
                    )}

                    {((introStage === 'playing_2' && introVoice2WordsCount > 0) ||
                      introStage === 'ready_next_1' ||
                      introStage === 'loading_3' ||
                      introStage === 'playing_3' ||
                      introStage === 'ready_next_2' ||
                      introStage === 'loading_4' ||
                      introStage === 'playing_4' ||
                      introStage === 'ready_plan') &&
                      CAREER_INTRO_STEPS.playing_2 && (
                        <div className="relative z-20 flex items-end gap-2.5 justify-start">
                          <img
                            src={fatimaMessageAvatar}
                            alt="Fatima Zara AI"
                            referrerPolicy="no-referrer"
                            className="hidden sm:block h-8 w-8 shrink-0 rounded-full border border-[#F59E0B]/55 object-cover shadow-[0_0_14px_rgba(245,158,11,0.3)]"
                          />
                          <div className="relative z-20 max-w-[52%] min-w-[210px] rounded-2xl rounded-bl-sm border border-[#8B5CF6]/40 bg-[#0C0B14]/80 backdrop-blur-md py-2.5 px-3.5 text-sm leading-relaxed text-[#F8FAFC] shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                            <p className="whitespace-pre-line text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              {deduplicateVoiceText(CAREER_INTRO_STEPS.playing_2.text)
                                .split(/\s+/)
                                .slice(
                                  0,
                                  introStage === 'playing_2'
                                    ? Math.max(1, introVoice2WordsCount)
                                    : deduplicateVoiceText(CAREER_INTRO_STEPS.playing_2.text).split(/\s+/).length
                                )
                                .join(' ')}
                            </p>
                            {introStage === 'playing_2' && introAudioBlocked && (
                              <button
                                type="button"
                                onClick={handleTapToHearIntroVoice}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                              >
                                <span>ðŸ”Š Tap to Hear Voice</span>
                              </button>
                            )}
                            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-[#FEF08A]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              <span>Fatima Zara</span>
                              <span>
                                {introStage === 'playing_2' ? 'Speaking...' : 'Voice Intro'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                    {(introStage === 'loading_3' ||
                      (introStage === 'playing_3' && introVoice3WordsCount === 0)) && (
                      <div className="relative z-20 max-w-[52%] min-w-[220px] rounded-2xl rounded-bl-sm border border-[#2563EB]/45 bg-[#0C0B14]/88 backdrop-blur-md px-4 py-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                            <span className="h-2.5 w-1 rounded-full bg-[#2563EB] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                            <span className="h-3.5 w-1 rounded-full bg-[#38BDF8] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#FEF08A] animate-pulse" />
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-[#F8FAFC]">
                            Fatima Zara AI is loading...
                          </span>
                        </div>
                        {introStage === 'playing_3' && introAudioBlocked && (
                          <button
                            type="button"
                            onClick={handleTapToHearIntroVoice}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                          >
                            <span>ðŸ”Š Tap to Hear Voice</span>
                          </button>
                        )}
                      </div>
                    )}

                    {((introStage === 'playing_3' && introVoice3WordsCount > 0) ||
                      introStage === 'ready_next_2' ||
                      introStage === 'loading_4' ||
                      introStage === 'playing_4' ||
                      introStage === 'ready_plan') &&
                      CAREER_INTRO_STEPS.playing_3 && (
                        <div className="relative z-20 flex items-end gap-2.5 justify-start">
                          <img
                            src={fatimaMessageAvatar}
                            alt="Fatima Zara AI"
                            referrerPolicy="no-referrer"
                            className="hidden sm:block h-8 w-8 shrink-0 rounded-full border border-[#F59E0B]/55 object-cover shadow-[0_0_14px_rgba(245,158,11,0.3)]"
                          />
                          <div className="relative z-20 max-w-[52%] min-w-[210px] rounded-2xl rounded-bl-sm border border-[#8B5CF6]/40 bg-[#0C0B14]/80 backdrop-blur-md py-2.5 px-3.5 text-sm leading-relaxed text-[#F8FAFC] shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                            <p className="whitespace-pre-line text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              {deduplicateVoiceText(CAREER_INTRO_STEPS.playing_3.text)
                                .split(/\s+/)
                                .slice(
                                  0,
                                  introStage === 'playing_3'
                                    ? Math.max(1, introVoice3WordsCount)
                                    : deduplicateVoiceText(CAREER_INTRO_STEPS.playing_3.text).split(/\s+/).length
                                )
                                .join(' ')}
                            </p>
                            {introStage === 'playing_3' && introAudioBlocked && (
                              <button
                                type="button"
                                onClick={handleTapToHearIntroVoice}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                              >
                                <span>ðŸ”Š Tap to Hear Voice</span>
                              </button>
                            )}
                            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-[#FEF08A]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              <span>Fatima Zara</span>
                              <span>
                                {introStage === 'playing_3' ? 'Speaking...' : 'Voice Intro'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                    {(introStage === 'loading_4' ||
                      (introStage === 'playing_4' && introVoice4WordsCount === 0)) && (
                      <div className="relative z-20 max-w-[52%] min-w-[220px] rounded-2xl rounded-bl-sm border border-[#2563EB]/45 bg-[#0C0B14]/88 backdrop-blur-md px-4 py-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                            <span className="h-2.5 w-1 rounded-full bg-[#2563EB] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                            <span className="h-3.5 w-1 rounded-full bg-[#38BDF8] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#FEF08A] animate-pulse" />
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-[#F8FAFC]">
                            Fatima Zara AI is loading...
                          </span>
                        </div>
                        {introStage === 'playing_4' && introAudioBlocked && (
                          <button
                            type="button"
                            onClick={handleTapToHearIntroVoice}
                            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                          >
                            <span>ðŸ”Š Tap to Hear Voice</span>
                          </button>
                        )}
                      </div>
                    )}

                    {((introStage === 'playing_4' && introVoice4WordsCount > 0) ||
                      introStage === 'ready_plan') &&
                      CAREER_INTRO_STEPS.playing_4 && (
                        <div className="relative z-20 flex items-end gap-2.5 justify-start">
                          <img
                            src={fatimaMessageAvatar}
                            alt="Fatima Zara AI"
                            referrerPolicy="no-referrer"
                            className="hidden sm:block h-8 w-8 shrink-0 rounded-full border border-[#F59E0B]/55 object-cover shadow-[0_0_14px_rgba(245,158,11,0.3)]"
                          />
                          <div className="relative z-20 max-w-[52%] min-w-[210px] rounded-2xl rounded-bl-sm border border-[#8B5CF6]/40 bg-[#0C0B14]/80 backdrop-blur-md py-2.5 px-3.5 text-sm leading-relaxed text-[#F8FAFC] shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                            <p className="whitespace-pre-line text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              {deduplicateVoiceText(CAREER_INTRO_STEPS.playing_4.text)
                                .split(/\s+/)
                                .slice(
                                  0,
                                  introStage === 'playing_4'
                                    ? Math.max(1, introVoice4WordsCount)
                                    : deduplicateVoiceText(CAREER_INTRO_STEPS.playing_4.text).split(/\s+/).length
                                )
                                .join(' ')}
                            </p>
                            {introStage === 'playing_4' && introAudioBlocked && (
                              <button
                                type="button"
                                onClick={handleTapToHearIntroVoice}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                              >
                                <span>ðŸ”Š Tap to Hear Voice</span>
                              </button>
                            )}
                            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-[#FEF08A]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              <span>Fatima Zara</span>
                              <span>
                                {introStage === 'playing_4' ? 'Speaking...' : 'Voice Intro'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                  </>
                ) : isIdeaIntroActive ? (
                  <>
                    {IDEA_INTRO_STEPS.slice(0, ideaStepNum).map((cfg, i) => {
                      const n = i + 1;
                      const cleanCfgText = deduplicateVoiceText(cfg.text);
                      const words = cleanCfgText.split(/\s+/);
                      const isCurrentStep = n === ideaStepNum;
                      if (isCurrentStep && (ideaStageLoading || (ideaWordCounts[i] ?? 0) === 0)) {
                        return null;
                      }
                      const isRevealed = !isCurrentStep || ideaStepFinished[i];
                      const visibleCount = isRevealed
                        ? words.length
                        : Math.max(1, ideaWordCounts[i] ?? 0);
                      return (
                        <div
                          key={`idea-intro-${n}`}
                          className="relative z-20 flex items-end gap-2.5 justify-start"
                        >
                          <img
                            src={fatimaMessageAvatar}
                            alt="Fatima Zara AI"
                            referrerPolicy="no-referrer"
                            className="hidden sm:block h-8 w-8 shrink-0 rounded-full border border-[#10B981]/55 object-cover shadow-[0_0_14px_rgba(16,185,129,0.3)]"
                          />
                          <div className="relative z-20 max-w-[52%] min-w-[210px] rounded-2xl rounded-bl-sm border border-[#10B981]/40 bg-[#0C0B14]/80 backdrop-blur-md py-2.5 px-3.5 text-sm leading-relaxed text-[#F8FAFC] shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                            <p className="whitespace-pre-line text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              {words.slice(0, visibleCount).join(' ')}
                            </p>
                            {isCurrentStep && !isRevealed && ideaAudioBlocked && (
                              <button
                                type="button"
                                onClick={handleTapToHearIdeaVoice}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                              >
                                <span>ðŸ”Š Tap to Hear Voice</span>
                              </button>
                            )}
                            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] font-mono text-[#6EE7B7] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                              <span>Fatima Zara</span>
                              <span>
                                {isCurrentStep && ideaSpeaking && !isRevealed
                                  ? 'Speaking...'
                                  : 'Voice Intro'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {(ideaStageLoading ||
                      (typeof ideaIntroStep === 'number' &&
                        !ideaStepFinished[ideaIntroStep - 1] &&
                        (ideaWordCounts[ideaIntroStep - 1] ?? 0) === 0)) && (
                      <div className="relative z-20 max-w-[52%] min-w-[220px] rounded-2xl rounded-bl-sm border border-[#2563EB]/45 bg-[#0C0B14]/88 backdrop-blur-md px-4 py-3.5 shadow-[0_12px_28px_rgba(0,0,0,0.55)]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                            <span className="h-2.5 w-1 rounded-full bg-[#2563EB] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                            <span className="h-3.5 w-1 rounded-full bg-[#38BDF8] animate-pulse" />
                            <span className="h-5 w-1 rounded-full bg-[#FEF08A] animate-pulse" />
                          </span>
                          <span className="text-xs sm:text-sm font-medium text-[#F8FAFC]">
                            Fatima Zara AI is loading...
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                ) : isWaitingForPaywall ? null : ( messages.map((msg, msgIdx) => {
                    const isAi = msg.sender === 'ai';
                    const isLastAiMessage =
                      isAi && msgIdx === messages.length - 1;
                    const activeQ27 =
                      !isIdea &&
                      canShowCareerQuestion &&
                      !isComplete &&
                      !isCareerBusy &&
                      !isCareerVoicePlaying &&
                      isLastAiMessage
                        ? activeCareerSlot?.question || null
                        : null;
                    const showCareerInteractive =
                      Boolean(activeQ27) &&
                      (activeQ27?.kind === 'mcq_with_other' ||
                        activeQ27?.kind === 'visual_choice_with_other') &&
                      (!msg.careerQuestionId27 ||
                        msg.careerQuestionId27 === activeQ27?.id);

                    const hasSpokenVoice =
                      Boolean(msg.voiceAudioUrl) ||
                      Boolean(msg.careerSubmitIntroNumber);
                    const careerDynamicText = !isIdea
                      ? msg.careerIsCompletionMessage
                        ? deduplicateVoiceText(
                            getCareerCompletionMessageText(
                              msg.careerFirstName || activeFirstName,
                              hasSpokenVoice ? 'roman' : language
                            )
                          )
                        : msg.careerSubmitIntroNumber
                        ? deduplicateVoiceText(
                            getCareerSubmitOpeningText(
                              msg.careerSubmitIntroNumber,
                              'roman'
                            )
                          )
                        : msg.careerQuestionId27
                        ? deduplicateVoiceText(
                            getCareerQuestion27(msg.careerQuestionId27)?.prompt[
                              hasSpokenVoice ? 'roman' : language
                            ] || msg.text
                          )
                        : hasSpokenVoice
                        ? deduplicateVoiceText(msg.text)
                        : msg.text
                      : msg.voiceAudioUrl
                      ? deduplicateVoiceText(msg.text)
                      : msg.text;

                    const isSpeakingThisMsg =
                      isAi && activeSegmentVoice?.messageId === msg.id;
                    const isVoiceLoadingThisMsg =
                      Boolean(isSpeakingThisMsg) &&
                      Boolean(activeSegmentVoice?.isLoading) &&
                      (activeSegmentVoice?.visibleWords ?? 0) === 0;
                    const displayedMsgText = isSpeakingThisMsg
                      ? activeSegmentVoice.visibleWords >=
                        activeSegmentVoice.totalWords
                        ? careerDynamicText
                        : getWordSlicePreservingNewlines(
                            activeSegmentVoice.fullText,
                            activeSegmentVoice.visibleWords
                          )
                      : careerDynamicText;

                    return (
                      <div key={msg.id} className="space-y-2">
                        <div
                          className={`relative z-20 flex items-end gap-2.5 justify-start ${
                            isAi ? '' : 'pl-3 sm:pl-5'
                          }`}
                        >
                          {isAi && (
                            <img
                              src={fatimaMessageAvatar}
                              alt="Fatima Zara AI"
                              referrerPolicy="no-referrer"
                              className="hidden sm:block h-8 w-8 shrink-0 rounded-full border border-[#F59E0B]/55 object-cover shadow-[0_0_14px_rgba(245,158,11,0.3)]"
                            />
                          )}
                          <div
                            className={`relative z-20 max-w-[52%] min-w-[200px] rounded-2xl backdrop-blur-md border py-2.5 px-3.5 text-sm leading-relaxed text-[#F8FAFC] ${
                              isAi
                                ? 'rounded-bl-sm bg-[#0C0B14]/80 border-[#8B5CF6]/40 shadow-[0_12px_28px_rgba(0,0,0,0.55)]'
                                : 'rounded-bl-sm bg-[#131120]/85 border-[#F59E0B]/45 shadow-[0_12px_28px_rgba(0,0,0,0.55)]'
                            }`}
                          >
                            {!isAi && msg.selectedImageSrc && (
                              <div className="mb-1.5 flex items-center gap-2.5">
                                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#F59E0B]/50 bg-[#050508]">
                                  <ResilientGameImage
                                    src={msg.selectedImageSrc}
                                    alt={msg.text}
                                    className="h-full w-full object-cover"
                                  />
                                  {msg.selectedImageKey && (
                                    <span className="absolute top-0.5 left-0.5 flex h-4 w-4 items-center justify-center rounded bg-[#050508]/90 font-mono text-[9px] font-extrabold text-[#FEF08A] border border-[#F59E0B]/50">
                                      {msg.selectedImageKey}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs sm:text-sm font-bold text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                                  {msg.text}
                                </p>
                              </div>
                            )}
                            {(!msg.selectedImageSrc || isAi) &&
                              (isVoiceLoadingThisMsg ? (
                                <div className="flex items-center gap-3 py-1">
                                  <span
                                    className="flex items-center gap-1 shrink-0"
                                    aria-hidden="true"
                                  >
                                    <span className="h-2.5 w-1 rounded-full bg-[#2563EB] animate-pulse" />
                                    <span className="h-5 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                                    <span className="h-3.5 w-1 rounded-full bg-[#38BDF8] animate-pulse" />
                                    <span className="h-5 w-1 rounded-full bg-[#FEF08A] animate-pulse" />
                                  </span>
                                  <span className="text-xs sm:text-sm font-medium text-[#F8FAFC]">
                                    Fatima Zara AI is loading...
                                  </span>
                                </div>
                              ) : (
                                <p className="whitespace-pre-line text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                                  {displayedMsgText}
                                </p>
                              ))}
                            {isSpeakingThisMsg && activeSegmentVoice.audioBlocked && (
                              <button
                                type="button"
                                onClick={handleTapToHearSegmentVoice}
                                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/60 bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] hover:bg-[#F59E0B]/25 transition-colors"
                              >
                                <span>ðŸ”Š Tap to Hear Voice</span>
                              </button>
                            )}
                            <div
                              className={`mt-1 flex items-center justify-between gap-2 text-[10px] font-mono drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                                isAi ? 'text-[#C4B5FD]' : 'text-[#FEF08A]'
                              }`}
                            >
                              <span>{isAi ? 'Fatima Zara' : language === 'roman' ? 'Aap' : 'You'}</span>
                              <span>
                                {isSpeakingThisMsg
                                  ? activeSegmentVoice.isLoading
                                    ? 'Loading...'
                                    : activeSegmentVoice.isPlaying
                                    ? 'Speaking...'
                                    : msg.timestamp
                                  : msg.timestamp}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Career 27-Q: Visual Choice + Inline Other */}
                        {showCareerInteractive &&
                          activeQ27 &&
                          activeQ27.kind === 'visual_choice_with_other' &&
                          activeQ27.options && (
                            <div className="relative z-20 ml-0 sm:ml-[42px] max-w-[78%] min-w-[240px] space-y-2.5">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                {activeQ27.options
                                  .filter((opt) => !opt.isOther)
                                  .map((opt) => {
                                    const formatted = `${opt.key} — ${opt[language]}`;
                                    return (
                                      <button
                                        key={opt.key}
                                        type="button"
                                        disabled={isCareerBusy || isCareerVoicePlaying}
                                        aria-label={`Option ${opt.key}`}
                                        onClick={() => {
                                          handleSend(formatted, 'Chip', {
                                            selectedKey: opt.key,
                                            selectedOption:
                                              opt.key as CareerMcqOptionKey,
                                            hiddenBackendValue: formatted,
                                            imageSrc: opt.imageSrc,
                                            careerQuestionId27: activeQ27.id,
                                          });
                                        }}
                                        className="group flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0C0B14]/95 text-left transition-all cursor-pointer hover:border-[#F59E0B] hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(245,158,11,0.28)] disabled:opacity-45 disabled:cursor-not-allowed"
                                      >
                                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#050508]">
                                          {opt.imageSrc && (
                                            <ResilientGameImage
                                              src={opt.imageSrc}
                                              alt={opt[language]}
                                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                          )}
                                          <span className="absolute top-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-lg border border-[#F59E0B]/60 bg-[#050508]/90 font-mono text-[11px] font-extrabold text-[#FEF08A] backdrop-blur-sm group-hover:border-[#F59E0B] group-hover:bg-[#F59E0B] group-hover:text-[#050508] transition-colors">
                                            {opt.key}
                                          </span>
                                        </div>
                                        <div className="p-2.5">
                                          <p className="text-[11.5px] font-medium leading-snug text-[#F8FAFC] group-hover:text-white">
                                            {opt[language]}
                                          </p>
                                        </div>
                                      </button>
                                    );
                                  })}
                              </div>

                              {activeQ27.options
                                .filter((opt) => opt.isOther)
                                .map((otherOpt) => (
                                  <div key={otherOpt.key} className="space-y-2">
                                    <button
                                      type="button"
                                      disabled={isCareerBusy || isCareerVoicePlaying}
                                      onClick={() => {
                                        setInlineOtherQuestionId((prev) =>
                                          prev === activeQ27.id ? null : activeQ27.id
                                        );
                                        setInlineOtherText('');
                                      }}
                                      className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left backdrop-blur-md transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                        inlineOtherQuestionId === activeQ27.id
                                          ? 'border-[#10B981]/80 bg-[#10B981]/15'
                                          : 'border-[#F59E0B]/40 bg-[#0C0B14]/95 hover:border-[#F59E0B]/80 hover:bg-[#131120]'
                                      }`}
                                    >
                                      <span className="flex h-7 px-2 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/45 bg-[#F59E0B]/15 font-mono text-[11px] font-extrabold text-[#FEF08A]">
                                        {otherOpt.key}
                                      </span>
                                      <span className="text-xs sm:text-[13px] font-medium leading-snug text-[#FEF08A]">
                                        {otherOpt[language]}
                                      </span>
                                    </button>

                                    {inlineOtherQuestionId === activeQ27.id && (
                                      <form
                                        onSubmit={(e) => {
                                          e.preventDefault();
                                          const clean = inlineOtherText.trim();
                                          if (!clean) return;
                                          handleSend(
                                            `${otherOpt.key} — ${clean}`,
                                            'Typed',
                                            {
                                              selectedKey: otherOpt.key,
                                              selectedOption:
                                                otherOpt.key as CareerMcqOptionKey,
                                              textResponse: clean,
                                              hiddenBackendValue: `${otherOpt.key} — ${clean}`,
                                              careerQuestionId27: activeQ27.id,
                                            }
                                          );
                                          setInlineOtherQuestionId(null);
                                          setInlineOtherText('');
                                        }}
                                        className="flex items-center gap-2 rounded-xl border border-[#10B981]/50 bg-[#050508]/95 p-2"
                                      >
                                        <input
                                          type="text"
                                          autoFocus
                                          value={inlineOtherText}
                                          onChange={(e) =>
                                            setInlineOtherText(e.target.value)
                                          }
                                          placeholder={
                                            language === 'roman'
                                              ? 'Apna jawab yahan likhein...'
                                              : 'Write your custom answer here...'
                                          }
                                          className="h-9 flex-1 rounded-lg border border-white/15 bg-[#0C0B14] px-3 text-xs text-white placeholder-[#94A3B8]/65 focus:border-[#10B981] focus:outline-none"
                                        />
                                        <button
                                          type="submit"
                                          disabled={!inlineOtherText.trim()}
                                          className="amber-cta inline-flex h-9 items-center gap-1 rounded-lg px-3.5 text-xs font-extrabold text-[#050508] disabled:opacity-45"
                                        >
                                          <span>{copy.sendLabel}</span>
                                          <Send className="h-3.5 w-3.5" />
                                        </button>
                                      </form>
                                    )}
                                  </div>
                                ))}
                            </div>
                          )}

                        {/* Career 27-Q: Structured MCQ + Inline Other */}
                        {showCareerInteractive &&
                          activeQ27 &&
                          activeQ27.kind === 'mcq_with_other' &&
                          activeQ27.options && (
                            <div className="relative z-20 ml-0 sm:ml-[42px] flex max-w-[66%] min-w-[235px] flex-col gap-2">
                              {activeQ27.options.map((opt) => {
                                const optionLabel = opt[language];
                                const formattedAnswer = `${opt.key} — ${optionLabel}`;
                                if (opt.isOther) {
                                  const isOpen =
                                    inlineOtherQuestionId === activeQ27.id;
                                  return (
                                    <div key={opt.key} className="space-y-2">
                                      <button
                                        type="button"
                                        disabled={isCareerBusy || isCareerVoicePlaying}
                                        onClick={() => {
                                          setInlineOtherQuestionId((prev) =>
                                            prev === activeQ27.id
                                              ? null
                                              : activeQ27.id
                                          );
                                          setInlineOtherText('');
                                        }}
                                        className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left backdrop-blur-md transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                          isOpen
                                            ? 'border-[#10B981]/80 bg-[#10B981]/15'
                                            : 'border-[#F59E0B]/40 bg-[#0C0B14]/95 hover:border-[#F59E0B]/80 hover:bg-[#131120]'
                                        }`}
                                      >
                                        <span className="flex h-7 min-w-[28px] px-1.5 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/45 bg-[#F59E0B]/15 font-mono text-[11px] font-extrabold text-[#FEF08A]">
                                          {opt.key}
                                        </span>
                                        <span className="text-xs sm:text-[13px] font-medium leading-snug text-[#FEF08A]">
                                          {optionLabel}
                                        </span>
                                      </button>

                                      {isOpen && (
                                        <form
                                          onSubmit={(e) => {
                                            e.preventDefault();
                                            const clean = inlineOtherText.trim();
                                            if (!clean) return;
                                            handleSend(
                                              `${opt.key} — ${clean}`,
                                              'Typed',
                                              {
                                                selectedKey: opt.key,
                                                selectedOption:
                                                  opt.key as CareerMcqOptionKey,
                                                textResponse: clean,
                                                hiddenBackendValue: `${opt.key} — ${clean}`,
                                                careerQuestionId27: activeQ27.id,
                                              }
                                            );
                                            setInlineOtherQuestionId(null);
                                            setInlineOtherText('');
                                          }}
                                          className="flex items-center gap-2 rounded-xl border border-[#10B981]/50 bg-[#050508]/95 p-2"
                                        >
                                          <input
                                            type="text"
                                            autoFocus
                                            value={inlineOtherText}
                                            onChange={(e) =>
                                              setInlineOtherText(e.target.value)
                                            }
                                            placeholder={
                                              language === 'roman'
                                                ? 'Apna jawab yahan likhein...'
                                                : 'Write your custom answer here...'
                                            }
                                            className="h-9 flex-1 rounded-lg border border-white/15 bg-[#0C0B14] px-3 text-xs text-white placeholder-[#94A3B8]/65 focus:border-[#10B981] focus:outline-none"
                                          />
                                          <button
                                            type="submit"
                                            disabled={!inlineOtherText.trim()}
                                            className="amber-cta inline-flex h-9 items-center gap-1 rounded-lg px-3.5 text-xs font-extrabold text-[#050508] disabled:opacity-45"
                                          >
                                            <span>{copy.sendLabel}</span>
                                            <Send className="h-3.5 w-3.5" />
                                          </button>
                                        </form>
                                      )}
                                    </div>
                                  );
                                }

                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    disabled={isCareerBusy || isCareerVoicePlaying}
                                    onClick={() => {
                                      handleSend(formattedAnswer, 'Chip', {
                                        selectedKey: opt.key,
                                        selectedOption:
                                          opt.key as CareerMcqOptionKey,
                                        hiddenBackendValue: formattedAnswer,
                                        careerQuestionId27: activeQ27.id,
                                      });
                                    }}
                                    className="group flex items-center gap-3 rounded-xl border border-[#8B5CF6]/30 bg-[#0C0B14]/95 px-3 py-2.5 text-left backdrop-blur-md transition-all cursor-pointer hover:border-[#F59E0B]/70 hover:bg-[#131120] hover:shadow-[0_0_18px_rgba(245,158,11,0.18)] disabled:opacity-45 disabled:cursor-not-allowed"
                                  >
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/45 bg-gradient-to-br from-[#F59E0B]/20 to-[#8B5CF6]/20 font-mono text-xs font-extrabold text-[#FEF08A] group-hover:border-[#F59E0B] group-hover:bg-[#F59E0B] group-hover:text-[#050508] transition-colors">
                                      {opt.key}
                                    </span>
                                    <span className="text-xs sm:text-[13px] font-medium leading-snug text-[#F8FAFC] group-hover:text-white">
                                      {optionLabel}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                        {/* Idea Check Interactive Cards / Pills / Multi-Select (hidden until Fatima Zara finishes speaking) */}
                        {isIdea &&
                          (isPaid ||
                            currentQuestionIndex <
                              paywallTriggerAfterQuestion) &&
                          !isComplete &&
                          !isIdeaBusy &&
                          !isIdeaIntroActive &&
                          !isIdeaVoicePendingOrPlaying &&
                          isLastAiMessage &&
                          msg.questionIndex === currentQuestionIndex &&
                          (() => {
                            const activeIdeaQ =
                              IDEA_QUESTIONS[currentQuestionIndex];
                            if (
                              !activeIdeaQ ||
                              activeIdeaQ.kind === 'open_text'
                            ) {
                              return null;
                            }

                            if (
                              (activeIdeaQ.kind === 'abc_other' ||
                                activeIdeaQ.kind === 'abcd_other') &&
                              activeIdeaQ.options
                            ) {
                              return (
                                <div className="relative z-20 ml-0 sm:ml-[42px] flex max-w-[66%] min-w-[235px] flex-col gap-2">
                                  {activeIdeaQ.options.map((opt) => {
                                    const optionLabel = opt[language];
                                    const formatted = `${opt.key} — ${optionLabel}`;
                                    return (
                                      <button
                                        key={opt.key}
                                        type="button"
                                        disabled={isIdeaBusy}
                                        onClick={() =>
                                          handleSend(formatted, 'Chip', {
                                            ideaSelectedKey: opt.key,
                                            hiddenBackendValue: formatted,
                                          })
                                        }
                                        className="group flex items-center gap-3 rounded-xl border border-[#10B981]/30 bg-[#0C0B14]/95 px-3 py-2.5 text-left backdrop-blur-md transition-all cursor-pointer hover:border-[#F59E0B]/80 hover:bg-[#131120] hover:shadow-[0_0_18px_rgba(245,158,11,0.2)] disabled:opacity-45 disabled:cursor-not-allowed"
                                      >
                                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/55 bg-gradient-to-br from-[#10B981]/25 to-[#F59E0B]/25 font-mono text-xs font-extrabold text-[#FEF08A] group-hover:border-[#F59E0B] group-hover:bg-[#F59E0B] group-hover:text-[#050508] transition-colors">
                                          {opt.key}
                                        </span>
                                        <span className="text-xs sm:text-[13px] font-medium leading-snug text-[#F8FAFC] group-hover:text-white">
                                          {optionLabel}
                                        </span>
                                      </button>
                                    );
                                  })}
                                  {activeIdeaQ.allowOtherButton && (
                                    <button
                                      type="button"
                                      disabled={isIdeaBusy}
                                      onClick={() => {
                                        if (isIdeaBusy) return;
                                        setIsOtherModeFocused(true);
                                        window.requestAnimationFrame(() => {
                                          inputRef.current?.focus();
                                        });
                                      }}
                                      className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                                        isOtherModeFocused
                                          ? 'border-[#10B981] bg-[#10B981]/20 text-[#6EE7B7]'
                                          : 'border-[#F59E0B]/45 bg-[#131120] text-[#FEF08A] hover:border-[#10B981]/70 hover:bg-[#10B981]/12 hover:text-white'
                                      }`}
                                    >
                                      <span>
                                        {language === 'roman'
                                          ? 'âœï¸ Other (Apna Jawab Likhein)'
                                          : 'âœï¸ Other (Write Your Own)'}
                                      </span>
                                    </button>
                                  )}
                                </div>
                              );
                            }

                            if (
                              activeIdeaQ.kind === 'single_pills_other' ||
                              activeIdeaQ.kind === 'single_pills'
                            ) {
                              return (
                                <div className="relative z-20 ml-0 sm:ml-[42px] flex max-w-[74%] flex-wrap items-center gap-2">
                                  {activeIdeaQ.chips.map((pill) => (
                                    <button
                                      key={pill}
                                      type="button"
                                      disabled={isIdeaBusy}
                                      onClick={() =>
                                        handleSend(pill, 'Chip', {
                                          ideaSelectedKey: 'OPEN',
                                          hiddenBackendValue: pill,
                                        })
                                      }
                                      className="rounded-xl border border-[#10B981]/35 bg-[#0C0B14]/95 px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] backdrop-blur-md transition-all cursor-pointer hover:border-[#F59E0B] hover:bg-[#F59E0B]/15 hover:text-[#FEF08A] disabled:opacity-45 disabled:cursor-not-allowed"
                                    >
                                      {pill}
                                    </button>
                                  ))}
                                  {activeIdeaQ.allowOtherButton && (
                                    <button
                                      type="button"
                                      disabled={isIdeaBusy}
                                      onClick={() => {
                                        if (isIdeaBusy) return;
                                        setIsOtherModeFocused(true);
                                        window.requestAnimationFrame(() => {
                                          inputRef.current?.focus();
                                        });
                                      }}
                                      className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                                        isOtherModeFocused
                                          ? 'border-[#10B981] bg-[#10B981]/20 text-[#6EE7B7]'
                                          : 'border-[#F59E0B]/45 bg-[#131120] text-[#FEF08A] hover:border-[#10B981]/70 hover:bg-[#10B981]/12 hover:text-white'
                                      }`}
                                    >
                                      {language === 'roman'
                                        ? 'âœï¸ Other (Apna Jawab Likhein)'
                                        : 'âœï¸ Other (Write Your Own)'}
                                    </button>
                                  )}
                                </div>
                              );
                            }

                            if (activeIdeaQ.kind === 'multi_select_confirm') {
                              const exclusiveOpt =
                                activeIdeaQ.exclusiveLastOption
                                  ? activeIdeaQ.chips[
                                      activeIdeaQ.chips.length - 1
                                    ]
                                  : null;
                              const toggleItem = (item: string) => {
                                setIdeaMultiSelected((prev) => {
                                  if (exclusiveOpt && item === exclusiveOpt) {
                                    return prev.includes(exclusiveOpt)
                                      ? []
                                      : [exclusiveOpt];
                                  }
                                  const withoutExclusive = exclusiveOpt
                                    ? prev.filter((x) => x !== exclusiveOpt)
                                    : prev;
                                  return withoutExclusive.includes(item)
                                    ? withoutExclusive.filter((x) => x !== item)
                                    : [...withoutExclusive, item];
                                });
                              };
                              return (
                                <div className="relative z-20 ml-0 sm:ml-[42px] flex max-w-[74%] min-w-[240px] flex-col gap-2">
                                  <div className="flex flex-wrap gap-2">
                                    {activeIdeaQ.chips.map((item) => {
                                      const checked =
                                        ideaMultiSelected.includes(item);
                                      return (
                                        <button
                                          key={item}
                                          type="button"
                                          disabled={isIdeaBusy}
                                          onClick={() => toggleItem(item)}
                                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                            checked
                                              ? 'border-[#F59E0B] bg-gradient-to-r from-[#10B981]/25 to-[#F59E0B]/20 text-[#FEF08A]'
                                              : 'border-white/15 bg-[#0C0B14]/90 text-[#CBD5E1] hover:border-[#10B981]/60 hover:text-white'
                                          }`}
                                        >
                                          <span
                                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                              checked
                                                ? 'border-[#F59E0B] bg-[#F59E0B] text-[#050508]'
                                                : 'border-white/30 bg-transparent'
                                            }`}
                                          >
                                            {checked && (
                                              <Check className="h-3 w-3 stroke-[3]" />
                                            )}
                                          </span>
                                          <span>{item}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                  <div>
                                    <button
                                      type="button"
                                      disabled={
                                        ideaMultiSelected.length === 0 ||
                                        isIdeaBusy
                                      }
                                      onClick={() => {
                                        const joined =
                                          ideaMultiSelected.join(', ');
                                        handleSend(joined, 'Chip', {
                                          ideaSelectedKey: 'MULTI',
                                          hiddenBackendValue: joined,
                                        });
                                      }}
                                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FEF08A] via-[#F59E0B] to-[#D97706] px-4 py-2 text-xs font-extrabold text-[#050508] shadow-[0_0_20px_rgba(245,158,11,0.32)] transition-transform hover:scale-[1.02] disabled:opacity-40 disabled:cursor-not-allowed"
                                    >
                                      <span>
                                        Confirm Selection (
                                        {ideaMultiSelected.length})
                                      </span>
                                      <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            }

                            return null;
                          })()}
                      </div>
                    );
                  })
                )}

                {/* Typing Indicator */}
                {effectiveIsTyping && (
                  <div className="relative z-20 flex items-end gap-2.5 justify-start">
                    <img
                      src={fatimaMessageAvatar}
                      alt="Fatima Zara typing"
                      referrerPolicy="no-referrer"
                      className="hidden sm:block h-8 w-8 shrink-0 rounded-full border border-[#F59E0B]/55 object-cover shadow-[0_0_14px_rgba(245,158,11,0.3)]"
                    />
                    <div className="flex items-center gap-2.5 rounded-2xl rounded-bl-sm border border-[#8B5CF6]/40 bg-[#0C0B14]/85 backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.55)] px-4 py-3">
                      <span className="flex items-center gap-1.5">
                        <span className="typing-dot-1 h-2 w-2 rounded-full bg-[#F59E0B]" />
                        <span className="typing-dot-2 h-2 w-2 rounded-full bg-[#8B5CF6]" />
                        <span className="typing-dot-3 h-2 w-2 rounded-full bg-[#10B981]" />
                      </span>
                      <span className="text-xs font-medium text-[#FEF08A]">
                        {language === 'roman'
                          ? 'Fatima Zara likh rahi hain...'
                          : 'Fatima Zara is writing...'}
                      </span>
                    </div>
                  </div>
                )}

                {/* 4-Second Post-Payment Unlock Celebration OR 7-Submit Milestone Celebration & Progress Poll */}
                {!isIdea && activeMilestoneSegment !== null && (() => {
                  const completedSub =
                    activeMilestoneSegment > 0
                      ? getCareerSubmitByNumber(activeMilestoneSegment)
                      : undefined;
                  const nextSub =
                    activeMilestoneSegment > 0 && activeMilestoneSegment < 7
                      ? getCareerSubmitByNumber(activeMilestoneSegment + 1)
                      : undefined;
                  const qCount = completedSub?.questions.length || 0;

                  return (
                    <div className="relative z-20 max-w-[68%] min-w-[250px] rounded-2xl border border-[#F59E0B]/65 bg-gradient-to-br from-[#0C0B14]/95 via-[#131120]/95 to-[#050508]/95 p-4 shadow-[0_0_36px_rgba(245,158,11,0.28),0_0_24px_rgba(139,92,246,0.22)] backdrop-blur-xl">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FEF08A]">
                          <Sparkles className="h-3 w-3 text-[#F59E0B]" />
                          <span>
                            {activeMilestoneSegment === 0
                              ? 'ASSESSMENT UNLOCKED'
                              : activeMilestoneSegment === 7
                              ? 'ASSESSMENT 100% COMPLETE'
                              : 'MILESTONE UNLOCKED'}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#10B981]">
                          {activeMilestoneSegment === 0
                            ? 'âœ“ PKR 99 Verified'
                            : `âœ“ ${qCount}/${qCount} Complete`}
                        </span>
                      </div>

                      <p className="mt-2 font-display text-sm sm:text-base font-extrabold text-white">
                        {activeMilestoneSegment === 0
                          ? language === 'roman'
                            ? 'âœ¨ 7-Submit Career Discovery Assessment Unlock Ho Gaya Hai...'
                            : 'âœ¨ Your 7-Submit Career Discovery Assessment Is Now Unlocked...'
                          : activeMilestoneSegment === 7
                          ? `ðŸ† ${completedSub?.submitCode}: ${completedSub?.title[language]} — 100% Complete`
                          : `âœ¨ ${completedSub?.submitCode}: ${completedSub?.title[language]} — 100% Complete`}
                      </p>

                      <p className="mt-1 text-xs text-[#CBD5E1]">
                        {activeMilestoneSegment === 0
                          ? language === 'roman'
                            ? 'Shukriya! Fatima Zara aapke liye Submit 01 aur Live Voice Guidance tayar kar rahi hain...'
                            : 'Thank you! Fatima Zara is initializing Submit 01 with Live Voice Guidance...'
                          : activeMilestoneSegment === 7
                          ? getCareerSubmitReactionPhrase(7)
                          : language === 'roman'
                          ? `${getCareerSubmitReactionPhrase(activeMilestoneSegment)} ${completedSub?.submitCode} mukammal ho chuka hai — ab ${nextSub?.submitCode}: ${nextSub?.title.roman} shuru ho raha hai...`
                          : `${getCareerSubmitReactionPhrase(activeMilestoneSegment)} ${completedSub?.submitCode} is calibrated — advancing to ${nextSub?.submitCode}: ${nextSub?.title.en}...`}
                      </p>

                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[10.5px] font-mono text-[#94A3B8] mb-1">
                          <span>
                            {activeMilestoneSegment === 0
                              ? 'Initializing 7-Submit Career Discovery Â· Live Voice'
                              : activeMilestoneSegment === 7
                              ? '7 of 7 Submits Unlocked — Tayyar Ho Rahi Hai Aapki Complete Report!'
                              : `Milestone Poll Â· ${activeMilestoneSegment} of 7 Submits Unlocked`}
                          </span>
                          <span className="font-bold text-[#FEF08A]">
                            {milestonePollPct}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08] p-[1px]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#8B5CF6] to-[#10B981] shadow-[0_0_14px_rgba(245,158,11,0.55)] transition-all duration-[1800ms] ease-out"
                            style={{ width: `${milestonePollPct}%` }}
                          />
                        </div>
                        {completedSub && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {completedSub.questions.map((sq) => (
                              <span
                                key={sq.id}
                                className="inline-flex items-center gap-0.5 rounded border border-[#10B981]/40 bg-[#10B981]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#6EE7B7]"
                              >
                                {sq.id} âœ“
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 4-Second Emerald + Gold Idea Check Submit Celebration (20% -> 40% -> 60% -> 80% -> 100%) */}
                {isIdea && ideaMilestoneStep !== null && (
                  <div className="relative z-20 max-w-[68%] min-w-[250px] rounded-2xl border border-[#F59E0B]/70 bg-gradient-to-br from-[#0C0B14]/95 via-[#071A16]/95 to-[#1B1308]/95 p-4 shadow-[0_0_36px_rgba(16,185,129,0.28),0_0_24px_rgba(245,158,11,0.24)] backdrop-blur-xl">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/55 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FEF08A]">
                        <Zap className="h-3 w-3 text-[#F59E0B]" />
                        <span>
                          {ideaMilestoneStep === 5
                            ? 'VENTURE AUDIT 100% COMPLETE'
                            : 'SUBMIT MILESTONE UNLOCKED'}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#10B981]">
                        âœ“ {IDEA_SUBMITS[ideaMilestoneStep - 1]?.questionIndexes.length || 0}/
                        {IDEA_SUBMITS[ideaMilestoneStep - 1]?.questionIndexes.length || 0} Complete
                      </span>
                    </div>

                    <p className="mt-2 font-display text-sm sm:text-base font-extrabold text-white">
                      {ideaMilestoneStep === 5
                        ? `ðŸ† ${IDEA_SUBMITS[4]?.submitCode}: ${IDEA_SUBMITS[4]?.title} — 100% Complete`
                        : `âš¡ ${IDEA_SUBMITS[ideaMilestoneStep - 1]?.submitCode}: ${IDEA_SUBMITS[ideaMilestoneStep - 1]?.title} — Complete!`}
                    </p>

                    <p className="mt-1 text-xs text-[#CBD5E1]">
                      {ideaMilestoneStep === 5
                        ? language === 'roman'
                          ? 'Shabash! Tamam 25 sawalat aur 5 Submits 100% mukammal ho chuke hain — aapka Executive Venture Blueprint tayar ho raha hai...'
                          : 'Congratulations! All 25 questions and 5 Submits are 100% complete — generating your Executive Venture Blueprint now...'
                        : language === 'roman'
                        ? `Shabash! ${IDEA_SUBMITS[ideaMilestoneStep - 1]?.submitCode} mukammal ho chuka hai — ab ${IDEA_SUBMITS[ideaMilestoneStep]?.submitCode}: ${IDEA_SUBMITS[ideaMilestoneStep]?.title} shuru ho raha hai...`
                        : `Great job! ${IDEA_SUBMITS[ideaMilestoneStep - 1]?.submitCode} is calibrated — advancing to ${IDEA_SUBMITS[ideaMilestoneStep]?.submitCode}: ${IDEA_SUBMITS[ideaMilestoneStep]?.title}...`}
                    </p>

                    <div className="mt-3">
                      <div className="mb-1 flex items-center justify-between text-[10.5px] font-mono text-[#94A3B8]">
                        <span>
                          {ideaMilestoneStep === 5
                            ? '5 of 5 Submits Complete — Venture Viability Radar 100%'
                            : `Venture Viability Radar Â· ${ideaMilestoneStep} of 5 Submits Complete`}
                        </span>
                        <span className="font-bold text-[#FEF08A]">
                          {ideaMilestonePct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08] p-[1px]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#10B981] via-[#34D399] to-[#F59E0B] shadow-[0_0_14px_rgba(245,158,11,0.65)] transition-all duration-[2800ms] ease-out"
                          style={{ width: `${ideaMilestonePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Paywall Prompt Card inside Chat when gated and intro is not active */}
                {!isCareerIntroActive && !isIdeaIntroActive && isWaitingForPaywall && (
                  <div className="relative z-20 max-w-[52%] min-w-[240px] rounded-2xl border border-[#F59E0B]/55 bg-[#0C0B14]/92 backdrop-blur-md p-4 shadow-lg">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start gap-2.5">
                        <Lock className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#F59E0B]" />
                        <div>
                          <p className="font-display text-sm font-bold text-[#F8FAFC]">
                            {isIdea
                              ? copy.unlockBanner
                              : language === 'roman'
                              ? 'Apna Career Plan aur 7-Submit Assessment Unlock Karein'
                              : 'Unlock Your 7-Submit Career Assessment & Plan'}
                          </p>
                          <p className="mt-1 text-xs text-[#CBD5E1]">
                            {isIdea
                              ? language === 'roman'
                                ? `${activeFirstName}, aapke idea ka Viability Score aur 7-Day Test ready hai.`
                                : `${activeFirstName}, your Idea Viability Score & 7-Day Test are ready.`
                              : language === 'roman'
                              ? 'PKR 99 pay karke Fatima Zara ke sath Submit 01 se 07 (Q01–Q27) ka complete Career Discovery shuru karein.'
                              : 'Pay PKR 99 to unlock Submit 01–07 (Q01–Q27) Career Discovery and your personalized Career Blueprint.'}
                          </p>
                          <p className="mt-1.5 rounded-lg border border-[#10B981]/35 bg-[#10B981]/10 px-2.5 py-1.5 text-[11px] text-[#6EE7B7]">
                            PKR {consultationFeePkr} mein yeh 1 mukammal report unlock hogi. Har naye Career check ya naye Idea verification ke liye alag PKR {consultationFeePkr} fee hogi.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenPaywall}
                        className="amber-cta inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#050508] whitespace-nowrap"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {copy.unlockButton.replace(/\b(499|99)\b/, String(consultationFeePkr))}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Interview Complete CTA & Tamper Lock inside Chat */}
                {isComplete && (
                  <div className="relative z-20 max-w-[54%] min-w-[240px] rounded-2xl border border-[#10B981]/50 bg-[#0C0B14]/92 backdrop-blur-md p-4 shadow-lg">
                    <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-[#6EE7B7]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>
                        Report Locked &amp; Saved in Vault
                        {activeSessionTransactionId ? ` Â· ${activeSessionTransactionId}` : ''}
                      </span>
                    </div>
                    <p className="mt-1.5 font-display text-sm sm:text-base font-bold text-[#F8FAFC]">
                      {isIdea
                        ? language === 'roman'
                          ? 'Aapka Complete Idea Blueprint, Day-1 Action Kit & Viral Toolkit Ready Hai!'
                          : 'Your Complete Idea Blueprint, Day-1 Action Kit & Viral Toolkit Are Ready!'
                        : copy.interviewCompleteNotice}
                    </p>
                    <div className="mt-3 flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={onGoToDashboard}
                        className="amber-cta inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#050508]"
                      >
                        <span>
                          {isIdea
                            ? language === 'roman'
                              ? 'Idea Blueprint Dashboard Kholein'
                              : 'Open Idea Blueprint Dashboard'
                            : copy.viewDashboardBtn}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      {onStartNewCheck && (
                        <button
                          type="button"
                          onClick={() => setPendingNewCheckMode(counselorMode)}
                          className="btn-prestige inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>
                            {isIdea
                              ? `+ New Idea Check (PKR ${consultationFeePkr})`
                              : `+ New Career Check (PKR ${consultationFeePkr})`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            </div>
          </div>

          {/* Voice Toast Notification */}
          {voiceToast && (
            <div className="mx-4 mb-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#050508]/95 px-4 py-2 text-xs text-[#F8FAFC]">
              {voiceToast}
            </div>
          )}

          {/* Active Voice Waveform Bar */}
          {isListening && (
            <div className="mx-4 mb-1.5 flex items-center justify-between gap-3 rounded-xl border border-[#10B981]/50 bg-[#10B981]/10 px-4 py-2">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="h-3 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                  <span className="h-5 w-1 rounded-full bg-[#10B981] animate-pulse" />
                  <span className="h-4 w-1 rounded-full bg-[#8B5CF6] animate-pulse" />
                  <span className="h-6 w-1 rounded-full bg-[#10B981] animate-pulse" />
                </span>
                <span className="text-xs font-medium text-[#6EE7B7]">
                  {copy.voiceListening}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleVoice}
                className="text-xs font-semibold text-white underline"
              >
                Stop
              </button>
            </div>
          )}

          {/* Mode B Compact 100% Idea Privacy & Zero-Leak Vault Shield */}
          {isIdea && !isWaitingForPaywall && !isComplete && (
            <div className="flex items-center gap-2 border-t border-[#10B981]/30 bg-gradient-to-r from-[#050508] via-[#0C0B14] to-[#050508] px-3.5 py-1.5 text-[11px] text-[#6EE7B7]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
              <span className="truncate font-medium">
                {language === 'roman'
                  ? 'ðŸ”’ 100% Idea Privacy Vault: Aapka idea encrypted aur mehfooz hai — kisi teesre shakhs ya company ke sath share nahi kiya jata.'
                  : 'ðŸ”’ 100% Idea Privacy Vault: Your idea is encrypted & protected — never shared with any third party or company.'}
              </span>
            </div>
          )}

          {/* Career Voice Intro Bottom Action Zone (Start / Next / Final Plan Buttons Only) */}
          {isCareerIntroActive &&
            (introStage === 'ready_start' ||
              introStage === 'ready_next_1' ||
              introStage === 'ready_next_2' ||
              introStage === 'ready_plan') && (
              <div className="flex items-center justify-center border-t border-white/[0.08] bg-[#0C0B14] px-4 py-3.5 sm:px-5">
                {introStage === 'ready_start' && (
                  <button
                    type="button"
                    onClick={() => {
                      unlockNextIntroAudioOnClick('/audio/career/intro-2.mp3');
                      setIntroStage('loading_2');
                    }}
                    className="amber-cta inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-extrabold text-[#050508] transition-transform hover:scale-[1.02]"
                  >
                    <span>Start</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                {introStage === 'ready_next_1' && (
                  <button
                    type="button"
                    onClick={() => {
                      unlockNextIntroAudioOnClick('/audio/career/intro-3.mp3');
                      setIntroStage('loading_3');
                    }}
                    className="btn-jade-dark inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-extrabold transition-transform hover:scale-[1.02]"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                {introStage === 'ready_next_2' && (
                  <button
                    type="button"
                    onClick={() => {
                      unlockNextIntroAudioOnClick('/audio/career/intro-4.mp3');
                      setIntroStage('loading_4');
                    }}
                    className="btn-jade-dark inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-extrabold transition-transform hover:scale-[1.02]"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}

                {introStage === 'ready_plan' && (
                  <button
                    type="button"
                    onClick={() => {
                      stopIntroAudioAndTimers();
                      setIntroStage('completed');
                      onOpenPaywall();
                    }}
                    className="amber-cta inline-flex min-w-[220px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-extrabold text-[#050508] transition-transform hover:scale-[1.02]"
                  >
                    <span>Apna Plan Hasil Karein</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

          {/* Idea Check Voice Intro Bottom Action Zone: button appears ONLY after the voice ends */}
          {isIdeaIntroActive &&
            !ideaStageLoading &&
            !ideaSpeaking &&
            ideaStepFinished[ideaStepNum - 1] && (
              <div className="flex items-center justify-center border-t border-white/[0.08] bg-[#0C0B14] px-4 py-3.5 sm:px-5">
                {ideaStepNum < 4 ? (
                  <button
                    type="button"
                    onClick={handleIdeaNext}
                    className={
                      ideaStepNum === 1
                        ? 'amber-cta inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-extrabold text-[#050508] transition-transform hover:scale-[1.02]'
                        : 'btn-jade-dark inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-extrabold transition-transform hover:scale-[1.02]'
                    }
                  >
                    <span>{ideaStepNum === 1 ? 'Start' : 'Next'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleIdeaPlanCta}
                    className="amber-cta inline-flex min-w-[220px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm sm:text-base font-extrabold text-[#050508] transition-transform hover:scale-[1.02]"
                  >
                    <span>Apna Plan Hasil Karein</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

          {/* Quick-Reply Pills / Submit 02 (2 Options + Other) + Thumb-Friendly Input Bar */}
          {!isCareerIntroActive &&
            !isIdeaIntroActive &&
            !isWaitingForPaywall &&
            !isComplete &&
            activeQuestion && (
              <div className="border-t border-white/[0.08] bg-[#0C0B14] px-3 pt-2.5 pb-2.5 sm:px-5">
                {(isIdea && isIdeaVoicePendingOrPlaying) ||
                (!isIdea && isCareerVoicePlaying) ? (
                  <div className="flex items-center justify-center gap-2.5 rounded-xl border border-[#F59E0B]/45 bg-[#050508] px-4 py-3 text-xs font-semibold text-[#FEF08A]">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="h-2.5 w-1 rounded-full bg-[#10B981] animate-pulse" />
                      <span className="h-4 w-1 rounded-full bg-[#F59E0B] animate-pulse" />
                      <span className="h-3 w-1 rounded-full bg-[#8B5CF6] animate-pulse" />
                    </span>
                    <span>
                      {language === 'roman'
                        ? 'Fatima Zara bol rahi hain... (Options voice complete hone ke baad khulein ge)'
                        : 'Fatima Zara is speaking... (Options unlock once voice finishes)'}
                    </span>
                  </div>
                ) : !isIdea &&
                  isPaid &&
                  activeCareerSlot &&
                  activeCareerSlot.question.kind !== 'voice_text' ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#8B5CF6]/35 bg-[#050508] px-4 py-2.5 text-xs text-[#CBD5E1]">
                    <span>
                      {language === 'roman'
                        ? 'Upar diye gaye cards mein se apna jawab chunein ya "Other" par click karke khud likhein.'
                        : 'Select one of the option cards above or tap "Other" to write your own answer.'}
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] font-bold text-[#FEF08A]">
                      {activeCareerSlot.question.id} / 27
                    </span>
                  </div>
                ) : (
                  <>
                    {activeQuestion.chips &&
                      activeQuestion.chips.length > 0 &&
                      (activeQuestion.allowOtherButton ? (
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          {activeQuestion.chips.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              disabled={isWorkspaceBusy}
                              onClick={() => handleSend(chip, 'Chip')}
                              className="rounded-full border border-[#8B5CF6]/35 bg-[#131120] px-3.5 py-2 text-xs font-semibold text-[#F8FAFC] transition-all hover:border-[#F59E0B]/75 hover:bg-[#F59E0B]/15 hover:text-[#FEF08A] disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              {chip}
                            </button>
                          ))}
                          <button
                            type="button"
                            disabled={isWorkspaceBusy}
                            onClick={() => {
                              if (isWorkspaceBusy) return;
                              setIsOtherModeFocused(true);
                              window.requestAnimationFrame(() => {
                                inputRef.current?.focus();
                              });
                            }}
                            className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                              isOtherModeFocused
                                ? 'border-[#10B981] bg-[#10B981]/15 text-[#6EE7B7]'
                                : 'border-[#F59E0B]/45 bg-[#131120] text-[#FEF08A] hover:border-[#10B981]/70 hover:bg-[#10B981]/10 hover:text-white'
                            }`}
                          >
                            {language === 'roman'
                              ? 'âœï¸ Other (Apna Jawab Likhein)'
                              : 'âœï¸ Other (Write Your Own)'}
                          </button>
                        </div>
                      ) : (
                        <div className="relative mb-3 flex items-center">
                          {canScrollLeft && (
                            <button
                              type="button"
                              onClick={() => scrollChipsBy(-200)}
                              aria-label="Scroll options left"
                              className="absolute left-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#050508]/95 text-white shadow-lg backdrop-blur-md hover:border-[#F59E0B] transition-colors"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                          )}

                          <div
                            ref={chipsScrollRef}
                            onScroll={updateChipScrollState}
                            className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto scroll-smooth touch-pan-x px-1 py-0.5 w-full"
                          >
                            {activeQuestion.chips.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                disabled={isWorkspaceBusy}
                                onClick={() => handleSend(chip, 'Chip')}
                                className="rounded-lg border border-white/[0.12] bg-[#131120] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#F59E0B]/70 hover:bg-[#F59E0B]/15 hover:text-[#FEF08A] whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
                              >
                                {chip}
                              </button>
                            ))}
                          </div>

                          {canScrollRight && (
                            <button
                              type="button"
                              onClick={() => scrollChipsBy(200)}
                              aria-label="Scroll options right"
                              className="absolute right-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#050508]/95 text-white shadow-lg backdrop-blur-md hover:border-[#F59E0B] transition-colors"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}

                    {trollGuardError && (
                      <div
                        role="alert"
                        className="mb-2.5 flex items-start gap-2 rounded-xl border border-[#F59E0B]/55 bg-[#F59E0B]/12 px-3.5 py-2.5 text-xs leading-relaxed text-[#FEF3C7]"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE047]" />
                        <span>{trollGuardError}</span>
                      </div>
                    )}

                    <form
                      onSubmit={handleFormSubmit}
                      className={`flex items-center gap-2 rounded-2xl transition-all ${
                        isOtherModeFocused
                          ? 'p-1 -m-1 ring-2 ring-[#F59E0B]/65 shadow-[0_0_22px_rgba(245,158,11,0.22)]'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        disabled={isWorkspaceBusy}
                        onClick={handleToggleVoice}
                        aria-label={copy.voiceButtonLabel}
                        title={copy.voiceButtonLabel}
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          isListening
                            ? 'animate-pulse border-[#10B981] bg-gradient-to-r from-[#10B981]/25 to-[#F59E0B]/20 text-[#6EE7B7] shadow-[0_0_20px_rgba(16,185,129,0.45)]'
                            : !isIdea
                            ? 'border-[#8B5CF6]/45 bg-[#131120] text-[#C4B5FD] hover:border-[#F59E0B]/70 hover:text-[#FEF08A]'
                            : 'border-white/[0.12] bg-[#131120] text-[#CBD5E1] hover:border-[#10B981]/50 hover:text-white'
                        }`}
                      >
                        {isListening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
                      </button>

                      <input
                        ref={inputRef}
                        type="text"
                        disabled={isWorkspaceBusy}
                        value={inputValue}
                        onChange={(e) => {
                          setInputValue(e.target.value);
                          if (trollGuardError) setTrollGuardError(null);
                        }}
                        placeholder={
                          isWorkspaceBusy
                            ? language === 'roman'
                              ? 'Fatima Zara jawab tayar kar rahi hain...'
                              : 'Fatima Zara is preparing the next question...'
                            : isOtherModeFocused
                            ? language === 'roman'
                              ? 'Apna custom jawab yahan type karein ya Mic se bolein...'
                              : 'Type your custom answer here or tap the Mic to speak...'
                            : activeQuestion.placeholder[language]
                        }
                        className={`h-11 flex-1 rounded-xl border bg-[#050508] px-4 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/65 focus:outline-none disabled:opacity-50 transition-colors ${
                          isOtherModeFocused
                            ? 'border-[#10B981]/75 focus:border-[#10B981]'
                            : 'border-white/[0.14] focus:border-[#F59E0B]'
                        }`}
                      />

                      <button
                        type="submit"
                        disabled={!inputValue.trim() || isWorkspaceBusy}
                        className="amber-cta flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-xs sm:text-sm font-extrabold text-[#050508] disabled:opacity-40 disabled:shadow-none shrink-0"
                      >
                        <span className="hidden sm:inline">{copy.sendLabel}</span>
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}
        </div>

        {/* LIVE DOSSIER SIDEBAR (Mobile: Stacked Below Chat | Desktop: 32% -> 4 cols, Equal Height 560px) */}
        <div className="flex w-full min-w-0 lg:col-span-4 lg:h-[560px]">
          <LiveDossierSidebar
            language={language}
            counselorMode={counselorMode}
            answers={answers}
            ideaAnswers={ideaAnswers}
            isPaid={isPaid}
            currentQuestionIndex={currentQuestionIndex}
            activeMilestoneSegment={activeMilestoneSegment}
            paywallTriggerAfterQuestion={paywallTriggerAfterQuestion}
            consultationFeePkr={consultationFeePkr}
            selectedDealContext={selectedDealContext}
            onTriggerPaywall={() => {
              stopIntroAudioAndTimers();
              interruptSegmentVoice();
              onOpenPaywall();
            }}
          />
        </div>
      </div>

      {/* Sleek Dark-Obsidian Glassmorphic Confirmation Modal for New Check / Reset */}
      {pendingNewCheckMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-check-confirm-title"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div className="beam-gold-black beam-thick sv-surface-card relative w-full max-w-md overflow-hidden rounded-2xl bg-[#0C0B14]/98 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FEF08A]">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3
                      id="new-check-confirm-title"
                      className="font-display text-base sm:text-lg font-extrabold text-white"
                    >
                      {isPaid
                        ? language === 'roman'
                          ? `Naya Check Shuru Karein? (PKR ${consultationFeePkr} Notice)`
                          : `Start a New Check? (PKR ${consultationFeePkr} Notice)`
                        : language === 'roman'
                        ? 'Chat Reset Karein?'
                        : 'Reset Current Check?'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingNewCheckMode(null)}
                  aria-label="Close confirmation dialog"
                  className="rounded-lg border border-white/[0.12] bg-[#050508] p-1.5 text-[#CBD5E1] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                {isPaid
                  ? language === 'roman'
                    ? `Agar aap ne is report ki payment (PKR ${consultationFeePkr}) di hui hai aur ab aap koi doosra Career ya naya Idea check karna chahte hain, to naye check ki mukammal report ke liye aapko dobara PKR ${consultationFeePkr} dene honge. (Aapki purani paid report My Vault mein mehfooz rahegi.) Kya aap naya check shuru karna chahte hain?`
                    : `You have already unlocked this report (PKR ${consultationFeePkr}). If you want to check another Career path or a new Idea, you will need to pay PKR ${consultationFeePkr} again to unlock the new full report. (Your existing paid report will stay safe in My Vault.) Do you want to start a new check?`
                  : language === 'roman'
                  ? 'Kya aap apni maujooda free chat ko reset karke Q1 se naya check shuru karna chahte hain?'
                  : 'Do you want to reset your current free preview chat and start fresh from Question 1?'}
              </p>

              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingNewCheckMode(null)}
                  className="btn-prestige rounded-xl px-4 py-2.5 text-xs font-bold"
                >
                  {isPaid ? 'No, Keep Current' : 'No, Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetMode = pendingNewCheckMode;
                    setPendingNewCheckMode(null);
                    stopIntroAudioAndTimers();
                    interruptSegmentVoice();
                    if (isPaid && onStartNewCheck) {
                      onStartNewCheck(targetMode);
                    } else {
                      onRestartInterview();
                      if (targetMode === 'career') {
                        restartCareerIntro();
                      }
                    }
                  }}
                  className="amber-cta rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#050508]"
                >
                  <span>{isPaid ? 'Yes, Start New Check' : 'Yes, Reset'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    {/* Login Gate Overlay: Show until user logs in (Voice Intro #1 only plays after 4s delay post-login) */}
      {showLoginGate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-gate-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div className="beam-gold-black beam-thick sv-surface-card relative w-full max-w-md overflow-hidden rounded-2xl bg-[#050508] shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
            <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#8B5CF6] via-[#FDE047] to-[#10B981]" />
            <div className="relative z-10 p-6 sm:p-8 text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-[#8B5CF6]/40 bg-gradient-to-br from-[#8B5CF6]/20 via-[#F59E0B]/10 to-[#10B981]/20">
                <User className="h-10 w-10 text-[#FEF08A]" />
              </div>
              <h2 id="login-gate-title" className="font-display text-xl sm:text-2xl font-extrabold text-white">
                {language === 'roman' ? 'Login Ya Signup Zaroori Hai' : 'Login or Signup Required'}
              </h2>
              <p className="mt-3 text-sm text-[#CBD5E1]">
                {language === 'roman'
                  ? 'AI Counselor se baat shuru karne ke liye pehle apna free account banaein ya login karein. Aapki pehli 4 sawalat bilkul free hain.'
                  : 'Please create a free account or sign in to start chatting with the AI Counselor. Your first 4 questions are completely free.'}
              </p>
              <div className="mt-5 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onOpenPaywall}
                  className="amber-cta flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-[#050508]"
                >
                  <User className="h-5 w-5" />
                  <span>{language === 'roman' ? 'Free Account Banaein' : 'Create Free Account'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    // The AuthGatewayModal will be opened by the parent App component
                    // This is handled via the onOpenAuth callback in Navbar
                    window.dispatchEvent(new CustomEvent('sv:open-auth', { detail: { tab: 'login' } }));
                  }}
                  className="btn-prestige flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/40 bg-[#131120] px-5 py-3 text-sm font-bold text-[#C4B5FD] hover:border-[#F59E0B] hover:text-white"
                >
                  <Lock className="h-5 w-5" />
                  <span>{language === 'roman' ? 'Login Karein' : 'Sign In'}</span>
                </button>
              </div>
              <p className="mt-4 text-xs text-[#94A3B8]">
                {language === 'roman'
                  ? 'Login ke baad Fatima Zara ki awaaz 4 second ke baad shuru hogi.'
                  : "Fatima Zara's voice intro starts 4 seconds after login."}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
