// Bulletproof multi-device Web Speech API engine with first-tap mobile unlock,
// asynchronous voice loading, strict locale fallback chain, and watchdog safety.
// Single-playback lock: activePlaybackLock prevents ANY concurrent speech (MP3 or TTS).

const VOICE_FALLBACK_ORDER = [
  'ur-PK',
  'ur-IN',
  'hi-IN',
  'en-GB',
  'en-US',
] as const;

let unlockInstalled = false;
let speechUnlocked = false;
let cachedVoices: SpeechSynthesisVoice[] = [];
let activeWatchdogTimer: number | null = null;
let activeKeepAliveTimer: number | null = null;
let activeUtteranceToken = 0;
// Strict single-playback lock: only ONE audio (MP3 element or TTS utterance) may play at a time.
let activePlaybackLock = false;
let activePlaybackToken = 0;

function readVoicesSafe(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    const list = window.speechSynthesis.getVoices();
    if (Array.isArray(list) && list.length > 0) {
      cachedVoices = list;
      return list;
    }
  } catch {
    // ignore speechSynthesis access errors
  }
  return cachedVoices;
}

function clearSpeechTimers(): void {
  if (typeof window === 'undefined') return;
  if (activeWatchdogTimer !== null) {
    window.clearTimeout(activeWatchdogTimer);
    activeWatchdogTimer = null;
  }
  if (activeKeepAliveTimer !== null) {
    window.clearInterval(activeKeepAliveTimer);
    activeKeepAliveTimer = null;
  }
}

/**
 * Acquire the global playback lock. Returns true if lock acquired, false if another playback is active.
 * Caller MUST call releasePlaybackLock() when done (including on error/cancel).
 */
export function acquirePlaybackLock(): boolean {
  if (activePlaybackLock) return false;
  activePlaybackLock = true;
  activePlaybackToken += 1;
  return true;
}

/** Release the global playback lock. Safe to call multiple times. */
export function releasePlaybackLock(): void {
  activePlaybackLock = false;
}

/** Check if a playback is currently holding the lock. */
export function isPlaybackLocked(): boolean {
  return activePlaybackLock;
}

export function pickBestFallbackVoice(
  voices: SpeechSynthesisVoice[],
  preferredOrder: readonly string[] = VOICE_FALLBACK_ORDER
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  for (const tag of preferredOrder) {
    const normalizedTag = tag.toLowerCase();
    const exactFemale = voices.find(
      (v) =>
        v.lang.toLowerCase() === normalizedTag &&
        /female|woman|natural|google|samantha|zia|uzma|heera|kalpana|lekha|libby|sonia/i.test(
          v.name
        )
    );
    if (exactFemale) return exactFemale;

    const exact = voices.find((v) => v.lang.toLowerCase() === normalizedTag);
    if (exact) return exact;

    const prefix = normalizedTag.split('-')[0];
    const partial = voices.find((v) =>
      v.lang.toLowerCase().startsWith(`${prefix}-`) || v.lang.toLowerCase() === prefix
    );
    if (partial) return partial;
  }

  return (
    voices.find((v) => /en/i.test(v.lang)) ||
    voices.find((v) => v.default) ||
    voices[0] ||
    null
  );
}

export function unlockSpeechSynthesis(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    const synth = window.speechSynthesis;
    readVoicesSafe();
    if (synth.paused) {
      synth.resume();
    }
    if (!speechUnlocked) {
      const primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      primer.rate = 2;
      primer.pitch = 1;
      primer.lang = 'en-US';
      primer.onend = () => {
        speechUnlocked = true;
      };
      primer.onerror = () => {
        speechUnlocked = true;
      };
      synth.speak(primer);
      speechUnlocked = true;
    }
  } catch {
    // ignore mobile speechSynthesis unlock error
  }
}

export function installSpeechSynthesisUnlock(): void {
  if (typeof window === 'undefined' || unlockInstalled) return;
  unlockInstalled = true;

  if ('speechSynthesis' in window) {
    const synth = window.speechSynthesis;
    const syncVoices = () => {
      readVoicesSafe();
    };
    syncVoices();
    try {
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', syncVoices);
      } else {
        synth.onvoiceschanged = syncVoices;
      }
    } catch {
      // ignore voiceschanged registration error
    }
  }

  const handleFirstGesture = () => {
    unlockSpeechSynthesis();
  };

  window.addEventListener('pointerdown', handleFirstGesture, {
    once: true,
    passive: true,
    capture: true,
  });
  window.addEventListener('touchstart', handleFirstGesture, {
    once: true,
    passive: true,
    capture: true,
  });
  window.addEventListener('click', handleFirstGesture, {
    once: true,
    passive: true,
    capture: true,
  });
}

function waitForVoicesIfEmpty(timeoutMs = 260): Promise<SpeechSynthesisVoice[]> {
  const existing = readVoicesSafe();
  if (existing.length > 0 || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve(existing);
  }

  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      try {
        if (typeof synth.removeEventListener === 'function') {
          synth.removeEventListener('voiceschanged', onChanged);
        }
      } catch {
        // ignore
      }
      resolve(readVoicesSafe());
    };

    const onChanged = () => {
      if (readVoicesSafe().length > 0) {
        finish();
      }
    };

    try {
      if (typeof synth.addEventListener === 'function') {
        synth.addEventListener('voiceschanged', onChanged);
      } else {
        synth.onvoiceschanged = onChanged;
      }
    } catch {
      // ignore
    }

    window.setTimeout(finish, timeoutMs);
  });
}

export function cancelSpeechUtterance(): void {
  activeUtteranceToken += 1;
  clearSpeechTimers();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

/**
 * Enhanced deduplication for Roman Urdu voice scripts.
 * Handles repeated consecutive words/phrases like "kamaal yar kamaal yar" -> "kamaal yar".
 * Also removes reaction prefixes that may appear twice.
 */
export function deduplicateVoiceText(rawText: string): string {
  const input = String(rawText || '').trim();
  if (!input) return '';

  // Reaction prefixes that may appear at start (and be repeated)
  const reactionPrefixes = [
    "that's great!",
    "that's great",
    'kamaal yaar!',
    'kamaal yaar',
    'kamal yaar!',
    'kamal yaar',
    'bohot khoob!',
    'bohot khoob',
    'bohat khoob!',
    'bohat khoob',
    'bohot acha!',
    'bohot acha',
    'bohat acha!',
    'bohat acha',
    'zabardast!',
    'zabardast',
    'fantastic!',
    'fantastic',
    'la-jawab!',
    'la-jawab',
    'mashaallah!',
    'mashaallah',
    'waah!',
    'waah',
    'kamaal!',
    'kamaal',
    'shabaash!',
    'shabaash',
  ];

  let out = input;
  let changed = true;
  // Iterate until no more changes (handles multiple layers of duplication)
  while (changed) {
    changed = false;
    const lower = out.toLowerCase();

    // 1. Remove duplicated reaction prefix at start
    for (const phrase of reactionPrefixes) {
      if (lower.startsWith(phrase)) {
        const afterFirst = out.slice(phrase.length);
        const wsMatch = afterFirst.match(/^([\s,.:;!?-]+)([\s\S]*)$/);
        if (wsMatch) {
          const rest = wsMatch[2];
          if (rest.toLowerCase().startsWith(phrase)) {
            const firstToken = out.slice(0, phrase.length);
            const secondRest = rest.slice(phrase.length).replace(/^[\s!?.]+/, '');
            out = secondRest ? `${firstToken}${firstToken.endsWith('!') ? '' : '!'} ${secondRest}` : firstToken;
            changed = true;
            break;
          }
        }
      }
    }
    if (changed) continue;

    // 2. Remove duplicated consecutive word/phrase anywhere in text
    // Matches: "word word" or "phrase phrase" (with optional punctuation between)
    const dupWordMatch = out.match(
      /^([\s\S]*?\b)([A-Za-z0-9''؀-ۿ\-]+)([!?.:,]*)\s+\2([!?.:,]*)\b([\s\S]*)$/i
    );
    if (dupWordMatch) {
      const prefix = dupWordMatch[1] || '';
      const word = dupWordMatch[2];
      const punct = dupWordMatch[3] || dupWordMatch[4] || '';
      const suffix = dupWordMatch[5] || '';
      out = `${prefix}${word}${punct}${suffix}`;
      changed = true;
      continue;
    }

    // 3. Remove duplicated consecutive phrase (multi-word) like "kamaal yaar kamaal yaar"
    const dupPhraseMatch = out.match(
      /^([\s\S]*?\b)([A-Za-z0-9''؀-ۿ\-]+(?:\s+[A-Za-z0-9''؀-ۿ\-]+){1,4})([!?.:,]*)\s+\2([!?.:,]*)\b([\s\S]*)$/i
    );
    if (dupPhraseMatch) {
      const prefix = dupPhraseMatch[1] || '';
      const phrase = dupPhraseMatch[2];
      const punct = dupPhraseMatch[3] || dupPhraseMatch[4] || '';
      const suffix = dupPhraseMatch[5] || '';
      out = `${prefix}${phrase}${punct}${suffix}`;
      changed = true;
      continue;
    }
  }

  return out;
}

export interface SpeakUtteranceOptions {
  preferredOrder?: readonly string[];
  defaultLang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  watchdogMs?: number;
  onStart?: () => void;
  onFinish?: () => void;
}

/**
 * speakUtteranceWithFallback with strict single-playback lock.
 * - Acquires global playback lock before speaking (blocks MP3 or other TTS)
 * - Releases lock on finish/error/cancel
 * - Deduplicates text before speaking
 * - Watchdog timer ensures playback doesn't hang indefinitely
 */
export function speakUtteranceWithFallback(
  rawText: string,
  options: SpeakUtteranceOptions = {}
): () => void {
  const cleanText = deduplicateVoiceText(rawText);
  if (!cleanText || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onFinish?.();
    return () => undefined;
  }

  // Try to acquire the global playback lock
  if (!acquirePlaybackLock()) {
    // Another playback (MP3 or TTS) is active - cancel this request
    options.onFinish?.();
    return () => undefined;
  }

  const token = ++activeUtteranceToken;
  clearSpeechTimers();
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore pre-cancel error
  }

  let finished = false;
  const markFinished = () => {
    if (finished) return;
    finished = true;
    clearSpeechTimers();
    releasePlaybackLock();
    options.onFinish?.();
  };

  const maxWatchdogMs =
    options.watchdogMs ?? Math.min(8500, Math.max(3200, cleanText.length * 135));

  activeWatchdogTimer = window.setTimeout(() => {
    if (token !== activeUtteranceToken) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    markFinished();
  }, maxWatchdogMs);

  void waitForVoicesIfEmpty(260).then((voices) => {
    if (token !== activeUtteranceToken || finished) {
      releasePlaybackLock();
      return;
    }
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      const preferredOrder = options.preferredOrder || VOICE_FALLBACK_ORDER;
      const chosenVoice = pickBestFallbackVoice(voices, preferredOrder);

      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang || options.defaultLang || 'ur-PK';
      } else {
        utterance.lang = options.defaultLang || 'ur-PK';
      }

      utterance.rate = options.rate ?? 0.98;
      utterance.pitch = options.pitch ?? 1.05;
      utterance.volume = options.volume ?? 0.95;

      utterance.onstart = () => {
        if (token === activeUtteranceToken) {
          options.onStart?.();
        }
      };
      utterance.onend = () => {
        if (token === activeUtteranceToken) {
          markFinished();
        }
      };
      utterance.onerror = () => {
        if (token === activeUtteranceToken) {
          markFinished();
        }
      };

      // Chrome/Android keep-alive: resume if browser auto-pauses speech mid-utterance
      activeKeepAliveTimer = window.setInterval(() => {
        if (token !== activeUtteranceToken || finished) {
          clearSpeechTimers();
          releasePlaybackLock();
          return;
        }
        try {
          if (synth.speaking && synth.paused) {
            synth.resume();
          }
        } catch {
          // ignore
        }
      }, 450);

      synth.speak(utterance);
    } catch {
      markFinished();
    }
  });

  return () => {
    if (token === activeUtteranceToken) {
      cancelSpeechUtterance();
      releasePlaybackLock();
    }
  };
}
