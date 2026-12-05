export type Language = 'roman' | 'en';

export type AppStage = 'landing' | 'chat' | 'dashboard';

export type CounselorMode = 'career' | 'idea';

export type PaymentMethod =
  | 'raast'
  | 'jazzcash'
  | 'easypaisa'
  | 'sadapay'
  | 'nayapay'
  | 'bank'
  | 'card'
  | (string & {});

export type Submit01QuestionId =
  | 's1_q02_lifestage'
  | 's1_q03_success'
  | 's1_q04_five_years'
  | 's1_q05_dream'
  | 's1_q06_decisions'
  | 's1_q07_unpressured_path';

export interface Submit01SubQuestion {
  id: Submit01QuestionId;
  number: number;
  code: string;
  prompt: {
    roman: string;
    en: string;
  };
  chips: string[];
  placeholder: {
    roman: string;
    en: string;
  };
}

export type Submit02QuestionId =
  | 's2_q01_subjects'
  | 's2_q02_exam_prep'
  | 's2_q03_learning_method'
  | 's2_q04_self_learned'
  | 's2_q05_strength';

export interface Submit02Option {
  roman: string;
  en: string;
}

export interface Submit02SubQuestion {
  id: Submit02QuestionId;
  number: number;
  code: string;
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit02Option, Submit02Option];
  placeholder: {
    roman: string;
    en: string;
  };
}

export type Submit03QuestionId =
  | 's3_q01_decision'
  | 's3_q02_failure'
  | 's3_q03_environment'
  | 's3_q04_risk'
  | 's3_q05_role'
  | 's3_q06_overload';

export type Submit03McqKey = 'A' | 'B' | 'C';

export interface Submit03McqOption {
  key: Submit03McqKey;
  roman: string;
  en: string;
}

export interface Submit03SubQuestion {
  id: Submit03QuestionId;
  number: number;
  code: string;
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export type Submit04QuestionId =
  | 's4_q01_exciting_work'
  | 's4_q02_daily_task'
  | 's4_q03_achievement'
  | 's4_q04_priority'
  | 's4_q05_long_run';

export interface Submit04SubQuestion {
  id: Submit04QuestionId;
  number: number;
  code: string;
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export type Submit05QuestionId =
  | 's5_q01_three_paths'
  | 's5_q02_two_hours'
  | 's5_q03_work_environment'
  | 's5_q04_thirty_days'
  | 's5_q05_strategy_change';

export interface Submit05ImageOption {
  key: Submit03McqKey;
  imageSrc: string;
  hiddenBackendValue: string;
}

export interface Submit05ImageSubQuestion {
  id: Submit05QuestionId;
  number: number;
  code: string;
  kind: 'image';
  prompt: {
    roman: string;
    en: string;
  };
  imageOptions: [Submit05ImageOption, Submit05ImageOption, Submit05ImageOption];
}

export interface Submit05TextSubQuestion {
  id: Submit05QuestionId;
  number: number;
  code: string;
  kind: 'text';
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export type Submit05SubQuestion =
  | Submit05ImageSubQuestion
  | Submit05TextSubQuestion;

export interface Submit05AnswerRecord {
  questionId: Submit05QuestionId;
  questionCode: string;
  questionText: string;
  selectedKey: Submit03McqKey | 'OTHER';
  hiddenBackendValue: string;
  displayLabel: string;
  imageSrc?: string;
  responseTimeSeconds: number;
  answeredAt: string;
}

export type Submit06QuestionId =
  | 's6_q01_new_task'
  | 's6_q02_logic_series'
  | 's6_q03_client_pressure'
  | 's6_q04_talent_visual';

export interface Submit06ImageSubQuestion {
  id: Submit06QuestionId;
  number: number;
  code: string;
  kind: 'image';
  prompt: {
    roman: string;
    en: string;
  };
  imageOptions: [Submit05ImageOption, Submit05ImageOption, Submit05ImageOption];
}

export interface Submit06TextSubQuestion {
  id: Submit06QuestionId;
  number: number;
  code: string;
  kind: 'text';
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export type Submit06SubQuestion =
  | Submit06ImageSubQuestion
  | Submit06TextSubQuestion;

export interface Submit06AnswerRecord {
  questionId: Submit06QuestionId;
  questionCode: string;
  questionText: string;
  selectedKey: Submit03McqKey | 'OTHER';
  hiddenBackendValue: string;
  displayLabel: string;
  imageSrc?: string;
  isLogicCorrect?: boolean;
  responseTimeSeconds: number;
  answeredAt: string;
}

export type Submit07QuestionId =
  | 's7_q01_device'
  | 's7_q02_fruits_puzzle'
  | 's7_q03_crisis_project'
  | 's7_q04_shop_value'
  | 's7_q05_game_visual';

export interface Submit07ImageSubQuestion {
  id: Submit07QuestionId;
  number: number;
  code: string;
  kind: 'image';
  prompt: {
    roman: string;
    en: string;
  };
  imageOptions: [Submit05ImageOption, Submit05ImageOption, Submit05ImageOption];
}

export interface Submit07TextSubQuestion {
  id: Submit07QuestionId;
  number: number;
  code: string;
  kind: 'text';
  puzzleImageSrc?: string;
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export type Submit07SubQuestion =
  | Submit07ImageSubQuestion
  | Submit07TextSubQuestion;

export interface Submit07AnswerRecord {
  questionId: Submit07QuestionId;
  questionCode: string;
  questionText: string;
  selectedKey: Submit03McqKey | 'OTHER';
  hiddenBackendValue: string;
  displayLabel: string;
  imageSrc?: string;
  isPuzzleCorrect?: boolean;
  responseTimeSeconds: number;
  answeredAt: string;
}

export type Submit08QuestionId =
  | 's8_q01_work_fit'
  | 's8_q02_work_environment'
  | 's8_q03_career_path'
  | 's8_q04_daily_time'
  | 's8_q05_primary_hurdle';

export interface Submit08SubQuestion {
  id: Submit08QuestionId;
  number: number;
  code: string;
  kind: 'text';
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export interface Submit08AnswerRecord {
  questionId: Submit08QuestionId;
  questionCode: string;
  questionText: string;
  selectedKey: Submit03McqKey | 'OTHER';
  hiddenBackendValue: string;
  displayLabel: string;
  responseTimeSeconds: number;
  answeredAt: string;
}

export type Submit09QuestionId =
  | 's9_q01_practical_work'
  | 's9_q02_work_proof'
  | 's9_q03_six_month_skill'
  | 's9_q04_proud_achievement';

export interface Submit09McqSubQuestion {
  id: Submit09QuestionId;
  number: number;
  code: string;
  kind: 'text';
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export interface Submit09OpenSubQuestion {
  id: Submit09QuestionId;
  number: number;
  code: string;
  kind: 'open';
  prompt: {
    roman: string;
    en: string;
  };
  placeholder: {
    roman: string;
    en: string;
  };
}

export type Submit09SubQuestion =
  | Submit09McqSubQuestion
  | Submit09OpenSubQuestion;

export interface Submit09AnswerRecord {
  questionId: Submit09QuestionId;
  questionCode: string;
  questionText: string;
  selectedKey: Submit03McqKey | 'OPEN' | 'OTHER';
  hiddenBackendValue: string;
  displayLabel: string;
  responseTimeSeconds: number;
  answeredAt: string;
}

export type Submit10QuestionId =
  | 's10_q01_decision_freedom'
  | 's10_q02_financial_reality'
  | 's10_q03_location_preference'
  | 's10_q04_priority_values'
  | 's10_q05_pressure_response'
  | 's10_q06_real_life_truth';

export interface Submit10McqSubQuestion {
  id: Submit10QuestionId;
  number: number;
  code: string;
  kind: 'text';
  prompt: {
    roman: string;
    en: string;
  };
  options: [Submit03McqOption, Submit03McqOption, Submit03McqOption];
}

export interface Submit10OpenSubQuestion {
  id: Submit10QuestionId;
  number: number;
  code: string;
  kind: 'open';
  prompt: {
    roman: string;
    en: string;
  };
  placeholder: {
    roman: string;
    en: string;
  };
}

export type Submit10SubQuestion =
  | Submit10McqSubQuestion
  | Submit10OpenSubQuestion;

export interface Submit10AnswerRecord {
  questionId: Submit10QuestionId;
  questionCode: string;
  questionText: string;
  selectedKey: Submit03McqKey | 'OPEN' | 'OTHER';
  hiddenBackendValue: string;
  displayLabel: string;
  responseTimeSeconds: number;
  answeredAt: string;
}

export type CareerQuestionId27 =
  | 'Q01'
  | 'Q02'
  | 'Q03'
  | 'Q04'
  | 'Q05'
  | 'Q06'
  | 'Q07'
  | 'Q08'
  | 'Q09'
  | 'Q10'
  | 'Q11'
  | 'Q12'
  | 'Q13'
  | 'Q14'
  | 'Q15'
  | 'Q16'
  | 'Q17'
  | 'Q18'
  | 'Q19'
  | 'Q20'
  | 'Q21'
  | 'Q22'
  | 'Q23'
  | 'Q24'
  | 'Q25'
  | 'Q26'
  | 'Q27';

export type CareerQuestionKind =
  | 'voice_text'
  | 'mcq_with_other'
  | 'visual_choice_with_other';

export type CareerMcqOptionKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'OTHER';

export interface CareerOption27 {
  key: CareerMcqOptionKey;
  roman: string;
  en: string;
  isOther?: boolean;
  imageSrc?: string;
}

export interface CareerQuestionDefinition27 {
  id: CareerQuestionId27;
  number: number;
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  kind: CareerQuestionKind;
  prompt: {
    roman: string;
    en: string;
  };
  options?: CareerOption27[];
  placeholder?: {
    roman: string;
    en: string;
  };
}

export interface CareerSubmitDefinition27 {
  submitNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  submitCode: string;
  questionRange: string;
  title: {
    roman: string;
    en: string;
  };
  subtitle: {
    roman: string;
    en: string;
  };
  questions: CareerQuestionDefinition27[];
}

export interface CareerAnswer27Entry {
  questionId: CareerQuestionId27;
  submitNumber?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  questionText?: string;
  selectedOption?: CareerMcqOptionKey | string;
  textResponse?: string;
  inputMethod?: 'Chip' | 'Typed' | 'Voice Mic';
  responseTimeSeconds: number;
  answeredAt?: string;
}

export type CareerAnswers27Map = Partial<
  Record<CareerQuestionId27, CareerAnswer27Entry>
>;

export interface AnswerSubmissionMeta {
  selectedKey?: CareerMcqOptionKey;
  selectedOption?: CareerMcqOptionKey;
  textResponse?: string;
  careerQuestionId27?: CareerQuestionId27;
  ideaSelectedKey?: 'A' | 'B' | 'C' | 'D' | 'OTHER' | 'MULTI' | 'OPEN';
  hiddenBackendValue?: string;
  imageSrc?: string;
  responseTimeSeconds?: number;
}

export interface StudentAnswers {
  career_answers_27?: CareerAnswers27Map;
  nameAndAge?: string;
  submit01SubAnswers?: Partial<Record<Submit01QuestionId, string>>;
  submit02SubAnswers?: Partial<Record<Submit02QuestionId, string>>;
  submit03SubAnswers?: Partial<Record<Submit03QuestionId, string>>;
  submit04SubAnswers?: Partial<Record<Submit04QuestionId, string>>;
  submit05SubAnswers?: Partial<Record<Submit05QuestionId, string>>;
  submit05Details?: Partial<Record<Submit05QuestionId, Submit05AnswerRecord>>;
  submit06SubAnswers?: Partial<Record<Submit06QuestionId, string>>;
  submit06Details?: Partial<Record<Submit06QuestionId, Submit06AnswerRecord>>;
  submit07SubAnswers?: Partial<Record<Submit07QuestionId, string>>;
  submit07Details?: Partial<Record<Submit07QuestionId, Submit07AnswerRecord>>;
  submit08SubAnswers?: Partial<Record<Submit08QuestionId, string>>;
  submit08Details?: Partial<Record<Submit08QuestionId, Submit08AnswerRecord>>;
  submit09SubAnswers?: Partial<Record<Submit09QuestionId, string>>;
  submit09Details?: Partial<Record<Submit09QuestionId, Submit09AnswerRecord>>;
  proudAchievement?: string;
  submit10SubAnswers?: Partial<Record<Submit10QuestionId, string>>;
  submit10Details?: Partial<Record<Submit10QuestionId, Submit10AnswerRecord>>;
  realLifeConstraint?: string;
  city?: string;
  education?: string;
  device?: string;
  dailyHours?: string;
  experience?: string;
  interest?: string;
  englishLevel?: string;
  careerGoal?: string;
  biggestFear?: string;
}

export type IdeaInteractionKind =
  | 'open_text'
  | 'abc_other'
  | 'abcd_other'
  | 'single_pills_other'
  | 'single_pills'
  | 'multi_select_confirm';

export type IdeaQuestionId =
  | 'founderIdentity'
  | 'coreBusinessIdea'
  | 'founderExperience'
  | 'businessKnowledgeDepth'
  | 'founderStrengths'
  | 'founderWeaknessesAndGaps'
  | 'businessModelFormat'
  | 'customerPainPoint'
  | 'realCustomerValidation'
  | 'payingMarketProof'
  | 'competitionIntensity'
  | 'uniqueCompetitiveEdge'
  | 'marketIntelligenceLevel'
  | 'targetMarketScope'
  | 'initialCapitalBracket'
  | 'existingAssets'
  | 'teamExecutionModel'
  | 'financialRunway'
  | 'launchReadiness'
  | 'thirtyDayActionPlan'
  | 'fundingFlexibility'
  | 'failurePreparedness'
  | 'riskManagementLimit'
  | 'adaptabilityScore'
  | 'founderCommitmentAndPreMortem';

export interface IdeaChoiceOption {
  key: 'A' | 'B' | 'C' | 'D';
  roman: string;
  en: string;
}

export interface IdeaAnswerRecord {
  questionId: IdeaQuestionId;
  submitNumber: 1 | 2 | 3 | 4 | 5;
  questionCode: string;
  questionText: string;
  selectedKey?: string;
  answerValue: string;
  responseTimeSeconds?: number;
  answeredAt: string;
}

export interface IdeaAnswers {
  // 25 granular 5-Submit Idea Check fields
  founderIdentity?: string;
  coreBusinessIdea?: string;
  founderExperience?: string;
  businessKnowledgeDepth?: string;
  founderStrengths?: string;
  founderWeaknessesAndGaps?: string;
  businessModelFormat?: string;
  customerPainPoint?: string;
  realCustomerValidation?: string;
  payingMarketProof?: string;
  competitionIntensity?: string;
  uniqueCompetitiveEdge?: string;
  marketIntelligenceLevel?: string;
  targetMarketScope?: string;
  initialCapitalBracket?: string;
  existingAssets?: string;
  teamExecutionModel?: string;
  financialRunway?: string;
  launchReadiness?: string;
  thirtyDayActionPlan?: string;
  fundingFlexibility?: string;
  failurePreparedness?: string;
  riskManagementLimit?: string;
  adaptabilityScore?: string;
  founderCommitmentAndPreMortem?: string;
  ideaDetails?: Partial<Record<IdeaQuestionId, IdeaAnswerRecord>>;
  // Legacy summary fields preserved for backward compatibility with Vault, Telemetry, and Seed data
  nameAndAge?: string;
  ideaSummary?: string;
  ideaCategory?: string;
  budget?: string;
  customerProblem?: string;
  targetMarket?: string;
  currentSkills?: string;
  dailyTimeTimeline?: string;
  biggestFear?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  questionIndex?: number;
  careerSubmitIntroNumber?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  careerQuestionId27?: CareerQuestionId27;
  careerIsCompletionMessage?: boolean;
  careerFirstName?: string;
  mcqSubQuestionId?:
    | Submit03QuestionId
    | Submit04QuestionId
    | Submit05QuestionId
    | Submit06QuestionId
    | Submit07QuestionId
    | Submit08QuestionId
    | Submit09QuestionId
    | Submit10QuestionId;
  puzzleImageSrc?: string;
  selectedImageSrc?: string;
  selectedImageKey?: CareerMcqOptionKey;
  voiceAudioUrl?: string;
}

export interface QuestionDefinition {
  id: Exclude<
    keyof StudentAnswers,
    | 'career_answers_27'
    | 'submit01SubAnswers'
    | 'submit02SubAnswers'
    | 'submit03SubAnswers'
    | 'submit04SubAnswers'
    | 'submit05SubAnswers'
    | 'submit05Details'
    | 'submit06SubAnswers'
    | 'submit06Details'
    | 'submit07SubAnswers'
    | 'submit07Details'
    | 'submit08SubAnswers'
    | 'submit08Details'
    | 'submit09SubAnswers'
    | 'submit09Details'
    | 'proudAchievement'
    | 'submit10SubAnswers'
    | 'submit10Details'
    | 'realLifeConstraint'
  >;
  number: number;
  phase: 'free' | 'deep';
  label: {
    roman: string;
    en: string;
  };
  prompt: {
    roman: string;
    en: string;
  };
  chips: string[];
  placeholder: {
    roman: string;
    en: string;
  };
}

export interface IdeaQuestionDefinition {
  id: IdeaQuestionId;
  number: number;
  submitNumber: 1 | 2 | 3 | 4 | 5;
  code: string;
  kind: IdeaInteractionKind;
  phase: 'free' | 'deep';
  label: {
    roman: string;
    en: string;
  };
  prompt: {
    roman: string;
    en: string;
  };
  chips: string[];
  options?: IdeaChoiceOption[];
  allowOtherButton?: boolean;
  exclusiveLastOption?: boolean;
  placeholder: {
    roman: string;
    en: string;
  };
}

export interface RoadmapTask {
  id: string;
  weekLabel: string;
  title: string;
  smartLearningModule: string;
  deliverable: string;
}

export interface RoadmapPhase {
  id: string;
  phaseLabel: string;
  title: string;
  objective: string;
  tasks: RoadmapTask[];
}

export interface SmartLearningCourse {
  id: string;
  levelBadge: string;
  title: string;
  subtitle: string;
  classesCount: number;
  duration: string;
  languageNote: string;
  originalPricePkr: number;
  voucherPricePkr: number;
  highlights: string[];
  syllabusModules: {
    moduleNumber: string;
    title: string;
    topics: string[];
  }[];
}

export interface SalaryStage {
  period: string;
  stageTitle: string;
  localPkr: string;
  remoteUsd: string;
  remotePkrApprox: string;
  milestoneNote: string;
}

export interface HiringTarget {
  name: string;
  category: 'Pakistani Company' | 'Global Platform';
  locationOrScope: string;
  applicationTip: string;
}

export interface CareerTrack {
  id: string;
  rankLabel: string;
  matchPercent: number;
  title: string;
  tagline: string;
  deviceCallout: string;
  fearResponse: string;
  meters: {
    earningSpeed: number;
    deviceCompatibility: number;
    remoteDollarPotential: number;
    pkJobDemand: number;
  };
  salaryProjection: SalaryStage[];
  roadmapPhases: RoadmapPhase[];
  courses: SmartLearningCourse[];
  hiringTargets: HiringTarget[];
}

export interface TimetableSlot {
  slotName: string;
  duration: string;
  activity: string;
  focusNote: string;
}

export interface DayOneActionKitData {
  whatsappScripts: { title: string; script: string }[];
  secondaryTabTitle: string;
  secondaryCards: { title: string; copy: string }[];
  surveyQuestions: string[];
}

export interface IdeaBlueprint {
  ideaTitle: string;
  ideaCategory: string;
  budgetTier: string;
  viabilityScore: number;
  verdictBadge: string;
  verdictHeadline: string;
  fatimaNote: string;
  pivotNeeded: boolean;
  pivotTitle: string;
  pivotSummary: string;
  leanMvpSteps: string[];
  greenFlags: string[];
  redFlags: string[];
  sevenDayTest: {
    day: string;
    task: string;
    signal: string;
  }[];
  planBShield: {
    triggerNote: string;
    changes: string[];
  };
  executiveReport: {
    founderReadinessNote: string;
    flawAuditPoints: string[];
    zeroRiskLaunchFormula: string[];
    stopLossShieldRule: string;
    roadmap306090: {
      horizon: string;
      focus: string;
      deliverables: string[];
    }[];
  };
  actionKit: DayOneActionKitData;
  matchedTrack: CareerTrack;
}

export interface ViralState {
  pollId: string;
  pollCreated: boolean;
  pollVotesYes: number;
  pollVotesNo: number;
  dnaCardShared: boolean;
  checkedDays: number[];
  referralCode: string;
  referredFriendsCount: number;
  paidReferralsCount: number;
  referralLinkCopied: boolean;
}

export interface SmartLearningDeal {
  id: string;
  dealNumber: string;
  badge: {
    roman: string;
    en: string;
  };
  title: string;
  subtitle: {
    roman: string;
    en: string;
  };
  deviceType: 'laptop' | 'mobile_pc';
  deviceAndDuration: {
    roman: string;
    en: string;
  };
  earningRange: string;
  courses: string[];
  outcome: {
    roman: string;
    en: string;
  };
}

export interface SelectedDealContext {
  dealId: string;
  dealTitle: string;
  selectedCourses: string[];
  isFullDeal: boolean;
}

export interface Tier1CourseStep {
  stepNumber: number;
  phaseLabel: {
    roman: string;
    en: string;
  };
  courseName: string;
  roleLabel: {
    roman: string;
    en: string;
  };
  description: {
    roman: string;
    en: string;
  };
  durationLabel: {
    roman: string;
    en: string;
  };
}

export interface DealSelectionAudit {
  selectedDealId: string;
  selectedDealNumber: string;
  selectedDealTitle: string;
  selectedCourses: string[];
  isFullDeal: boolean;
  matchScore: number;
  isIdealMatch: boolean;
  statusLabel: {
    roman: string;
    en: string;
  };
  honestFeedback: {
    roman: string;
    en: string;
  };
  recommendedAdjustment: {
    roman: string;
    en: string;
  } | null;
}

export interface RuledOutDealReason {
  dealId: string;
  dealNumber: string;
  dealTitle: string;
  reason: {
    roman: string;
    en: string;
  };
}

export interface DealDiagnosticBlueprint {
  recommendedDeal: SmartLearningDeal;
  matchedDeals: SmartLearningDeal[];
  matchPercent: number;
  tier1Steps: Tier1CourseStep[];
  whyChosenSummary: {
    roman: string;
    en: string;
  };
  parentBundleComparison: {
    roman: string;
    en: string;
  };
  selectionAudit: DealSelectionAudit | null;
  ruledOutDeals: RuledOutDealReason[];
  deterministicVoucherCode: string;
}

