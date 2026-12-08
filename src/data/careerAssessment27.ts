import {
  CareerAnswer27Entry,
  CareerQuestionDefinition27,
  CareerQuestionId27,
  CareerSubmitDefinition27,
  Language,
  StudentAnswers,
} from '../types/career';
import { deduplicateVoiceText } from '../utils/speechVoiceEngine';

import careerSubmitsData from '../../questions/career.27.submits.json';

export const CAREER_SUBMITS: CareerSubmitDefinition27[] =
  careerSubmitsData.submits as unknown as CareerSubmitDefinition27[];

export const CAREER_QUESTIONS_27: CareerQuestionDefinition27[] =
  CAREER_SUBMITS.flatMap((s) => s.questions);

export function getCareerSubmitByNumber(
  submitNumber: number
): CareerSubmitDefinition27 | undefined {
  return CAREER_SUBMITS.find((s) => s.submitNumber === submitNumber);
}

export function getCareerQuestion27(
  id?: CareerQuestionId27 | null
): CareerQuestionDefinition27 | undefined {
  if (!id) return undefined;
  return CAREER_QUESTIONS_27.find((q) => q.id === id);
}

const CAREER_SUBMIT_REACTIONS: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, string> = {
  1: 'Zabardast!',
  2: 'Kamaal Yaar!',
  3: 'Bohot Khoob!',
  4: 'Fantastic!',
  5: "That's Great!",
  6: 'Bohot Acha!',
  7: 'Mukammal! Aap ke saare marhalay poore ho chuke hain, ab aapka career blueprint tayyar ho raha hai.',
};

export function getCareerSubmitReactionPhrase(
  completedSubmitNumber: number
): string {
  if (completedSubmitNumber >= 1 && completedSubmitNumber <= 7) {
    return CAREER_SUBMIT_REACTIONS[
      completedSubmitNumber as 1 | 2 | 3 | 4 | 5 | 6 | 7
    ];
  }
  return 'Zabardast!';
}

export function getCareerSubmitOpeningText(
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  _lang: Language
): string {
  const submit = getCareerSubmitByNumber(submitNumber);
  if (!submit || !submit.questions[0]) return '';
  // Spoken voice dialogues from Fatima Zara AI always display in Roman Urdu regardless of UI language toggle.
  const firstPrompt = submit.questions[0].prompt.roman;

  if (submitNumber === 1) {
    const header = `Dil se mubarakbaad! Aapka 7-Submit Career Discovery Assessment unlock ho chuka hai — chaliye ${submit.submitCode}: ${submit.title.roman} se shuru karte hain.`;
    return deduplicateVoiceText(`${header}\n\n${firstPrompt}`);
  }

  const prevNumber = submitNumber - 1;
  const prev = getCareerSubmitByNumber(prevNumber);
  const reaction = getCareerSubmitReactionPhrase(prevNumber);
  const header = `${reaction} Aapka ${prev?.submitCode || `Submit 0${prevNumber}`}: ${prev?.title.roman || ''} 100% mukammal ho chuka hai. Ab chalte hain ${submit.submitCode}: ${submit.title.roman} ki taraf:`;

  return deduplicateVoiceText(`${header}\n\n${firstPrompt}`);
}

export function getCareerCompletionMessageText(
  firstName: string,
  lang: Language
): string {
  const finalReaction = getCareerSubmitReactionPhrase(7);
  const raw =
    lang === 'roman'
      ? `${finalReaction} Shukriya ${firstName}! Maine aapki shakhsiyat, seekhne ke DNA, wasail aur zindagi ki haqeeqat ke mutabiq complete Career Intelligence Report tayar karne ka process shuru kar diya hai.`
      : `${finalReaction} Thank you ${firstName}! We are now synthesizing your complete Career Intelligence Report calibrated to your traits, resources, and real-life goals.`;
  return deduplicateVoiceText(raw);
}

export function getAnsweredCareerCount27(answers: StudentAnswers): number {
  const map = answers.career_answers_27 || {};
  return CAREER_QUESTIONS_27.filter((q) => Boolean(map[q.id])).length;
}

export function getCareerSubmitProgress(
  answers: StudentAnswers,
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  lang: Language = 'roman'
): {
  total: number;
  answered: number;
  complete: boolean;
  summaryTrait: string;
} {
  const submit = getCareerSubmitByNumber(submitNumber);
  if (!submit) {
    return { total: 0, answered: 0, complete: false, summaryTrait: '' };
  }
  const map = answers.career_answers_27 || {};
  const answeredEntries = submit.questions
    .map((q) => map[q.id])
    .filter((e): e is CareerAnswer27Entry => Boolean(e));

  const total = submit.questions.length;
  const answered = answeredEntries.length;
  const complete = total > 0 && answered >= total;

  let summaryTrait = '';
  if (answeredEntries.length > 0) {
    const pick =
      answeredEntries[answeredEntries.length - 1];
    summaryTrait = formatCareer27AnswerDisplay(pick, lang);
  }

  return { total, answered, complete, summaryTrait };
}

export function getCompletedCareerSubmitsCount(answers: StudentAnswers): number {
  return CAREER_SUBMITS.filter(
    (s) => getCareerSubmitProgress(answers, s.submitNumber).complete
  ).length;
}

export function getNextUnansweredCareerQuestion(answers: StudentAnswers): {
  submitIndex: number;
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  submit: CareerSubmitDefinition27;
  question: CareerQuestionDefinition27;
  questionIndexInSubmit: number;
  totalInSubmit: number;
  globalIndex: number;
} | null {
  const map = answers.career_answers_27 || {};
  let globalIndex = 0;

  for (let sIdx = 0; sIdx < CAREER_SUBMITS.length; sIdx += 1) {
    const submit = CAREER_SUBMITS[sIdx];
    for (let qIdx = 0; qIdx < submit.questions.length; qIdx += 1) {
      const q = submit.questions[qIdx];
      if (!map[q.id]) {
        return {
          submitIndex: sIdx,
          submitNumber: submit.submitNumber,
          submit,
          question: q,
          questionIndexInSubmit: qIdx,
          totalInSubmit: submit.questions.length,
          globalIndex,
        };
      }
      globalIndex += 1;
    }
  }

  return null;
}

export function formatCareer27AnswerDisplay(
  entry: CareerAnswer27Entry,
  lang: Language = 'roman'
): string {
  const q = getCareerQuestion27(entry.questionId);
  if (entry.textResponse && entry.selectedOption) {
    return `${entry.selectedOption} — ${entry.textResponse}`;
  }
  if (entry.textResponse) {
    return entry.textResponse;
  }
  if (entry.selectedOption && q?.options) {
    const matchedOpt = q.options.find((o) => o.key === entry.selectedOption);
    if (matchedOpt) {
      return `${matchedOpt.key} — ${matchedOpt[lang]}`;
    }
    return entry.selectedOption;
  }
  return '';
}

export function deriveCareerLegacyFieldsFrom27(
  qId: CareerQuestionId27,
  entry: CareerAnswer27Entry,
  formattedText: string,
  prevAnswers: StudentAnswers
): Partial<StudentAnswers> {
  const patch: Partial<StudentAnswers> = {};

  if (qId === 'Q01') {
    patch.nameAndAge = formattedText;
    patch.proudAchievement = prevAnswers.proudAchievement || formattedText;
  } else if (qId === 'Q02') {
    patch.interest = formattedText;
  } else if (qId === 'Q03') {
    patch.careerGoal = prevAnswers.careerGoal || formattedText;
  } else if (qId === 'Q08') {
    patch.proudAchievement = formattedText;
  } else if (qId === 'Q11') {
    patch.interest = formattedText;
  } else if (qId === 'Q19') {
    patch.experience = formattedText;
  } else if (qId === 'Q20') {
    patch.proudAchievement = formattedText;
    patch.experience = prevAnswers.experience || formattedText;
  } else if (qId === 'Q21' || qId === 'Q22') {
    patch.careerGoal = formattedText;
  } else if (qId === 'Q23') {
    if (entry.selectedOption === 'A') {
      patch.dailyHours = '1–2 Hours Daily';
    } else if (entry.selectedOption === 'B') {
      patch.dailyHours = '3–5 Hours Daily';
    } else if (entry.selectedOption === 'C') {
      patch.dailyHours = '6+ Hours Daily';
    } else {
      patch.dailyHours = formattedText;
    }
  } else if (qId === 'Q24') {
    if (entry.selectedOption === 'A') {
      patch.device = 'Laptop / PC Hai 💻';
    } else if (entry.selectedOption === 'B') {
      patch.device = 'Sirf Mobile Hai 📱';
    } else if (entry.selectedOption === 'C') {
      patch.device = 'Limited Digital Resources (Ground / Low-Resource)';
    } else {
      patch.device = formattedText;
    }
  } else if (qId === 'Q25') {
    patch.biggestFear = formattedText;
  } else if (qId === 'Q27') {
    patch.realLifeConstraint = formattedText;
  }

  return patch;
}
