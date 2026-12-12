export type ReportLanguage = 'en' | 'roman';

export type TemporalDecayPattern =
  | 'Fast-then-Slow'
  | 'Consistent Deliberate'
  | 'Slow-then-Fast Impulsive';

export type SmartLearningIdeaTrack =
  | 'AI Agents & Business Automation'
  | 'Meta & TikTok Performance Ads'
  | 'Shopify E-Commerce & Dropshipping'
  | 'Short-Form Video & Commercial Content';

export interface IdeaEvidenceRow {
  claim: string;
  observedBehavior: string;
  status: 'Aligned' | 'Caution' | 'Gap';
}

export interface IdeaMistakeFlaw {
  title: string;
  sourceEvidence: string;
  day45Damage: string;
  severity: 'Critical' | 'High';
}

export interface IdeaValidationStep {
  dayRange: string;
  action: string;
  passSignal: string;
}

export interface IdeaRoadmapPhase {
  phaseLabel: string;
  focus: string;
  tasks: string[];
}

export interface SmartLearningRecommendedDeal {
  dealId: string;
  dealNumber: string;
  title: string;
  tierRole: 'primary' | 'complementary';
  verifiedBadge: string;
  durationBadge: string;
  certificateBadge: string;
  essentialReasons: [string, string] | string[];
  svVipNotice: string;
}

export interface IdeaEightModuleLangContent {
  module1: {
    scorePercent: number;
    statusBadge: 'HIGH POTENTIAL' | 'NEEDS RE-ENGINEERING' | 'CRITICAL LOSS ALERT';
    verdictHeadline: string;
    verdictLines: [string, string, string] | string[];
  };
  module2: {
    selfReportedConfidence: number;
    observedConsistency: number;
    gapPercent: number;
    temporalDecayPattern: TemporalDecayPattern;
    baselineSpeedSeconds: number;
    hardQuestionSpeedSeconds: number;
    temporalDecaySummary: string;
    evidenceRows: IdeaEvidenceRow[];
  };
  module3: {
    flaws: IdeaMistakeFlaw[];
  };
  module4: {
    stepsBadge: string;
    originalRawModel: string;
    reEngineeredModel: string;
    modelShiftSummary: string;
    unitEconomics: {
      sellingPricePkr: string;
      unitCostPkr: string;
      grossMarginPercent: string;
      targetCacPkr: string;
      preOrderStructure: string;
    };
  };
  module5: {
    startingCapitalPkr: number;
    estimatedMonthlyBurnPkr: number;
    currentExpiryLabel: string;
    pivotedRunwayLabel: string;
    capitalHalfLifeDays: number;
    pivotedHalfLifeDays: number;
    simulatorNote: string;
  };
  module6: {
    experimentTitle: string;
    maxTestBudgetPkr: string;
    budgetCapNote: string;
    steps: IdeaValidationStep[];
  };
  module7: {
    phases: IdeaRoadmapPhase[];
    stopLossRedFlags: string[];
    stopLossTriggerRule: string;
  };
  module8: {
    recommendedTrackTitle: SmartLearningIdeaTrack | string;
    durationLabel: string;
    whyThisStopsLoss: string;
    outcomes: string[];
    certificateNote: string;
    solutionDirective?: string;
    deals?: SmartLearningRecommendedDeal[];
  };
}

export interface CareerEvidenceRow {
  claim: string;
  observedTrait: string;
  alignment: 'Aligned' | 'Divergent' | 'Watch';
}

export interface CareerPathwayComparisonRow {
  pathway:
    | 'Medical / Traditional'
    | 'Engineering / Corporate'
    | 'Digital / AI Economy'
    | 'Business / Freelance';
  fiveYearTimeline: string;
  skillGap: string;
  estimatedCost: string;
  incomeGrowthTrajectory: string;
  fitVerdict: string;
}

export interface CareerTrapItem {
  pathName: string;
  whyWastes24Months: string;
}

export interface CareerMonthMilestone {
  horizon: string;
  goal: string;
  milestones: string[];
}

export interface CareerDailyScheduleSlot {
  timeBlock: string;
  duration: string;
  focus: string;
}

export interface CareerEightModuleLangContent {
  module1: {
    clarityScore: number;
    coreStrengths: string[];
    blindSpots: string[];
    temporalDecayCurveSummary: string;
    baselineSpeedSeconds: number;
    hardQuestionSpeedSeconds: number;
    deviceCalibrationNote: string;
  };
  module2: {
    selfImageScore: number;
    observedBehavioralScore: number;
    gapPercent: number;
    evidenceRows: CareerEvidenceRow[];
  };
  module3: {
    primaryTrackTitle: string;
    primaryMatchPercent: number;
    primaryCognitiveReasoning: string;
    primaryTrajectory2026_2027: string;
    backupTrackTitle: string;
    backupMatchPercent: number;
    backupReasoning: string;
    backupTrajectory: string;
  };
  module4: {
    rows: CareerPathwayComparisonRow[];
  };
  module5: {
    trapTitle: string;
    riskLevel: 'High Trap Risk' | 'Moderate Trap Risk';
    trapsToAvoid: CareerTrapItem[];
  };
  module6: {
    dailyHoursLabel: string;
    deviceCalibration: string;
    months: CareerMonthMilestone[];
    dailyRoutine: CareerDailyScheduleSlot[];
  };
  module7: {
    greetingHeader: string;
    summaryBullets: string[];
    closingAssurance: string;
  };
  module8: {
    hideForDedicatedNonIt: boolean;
    dedicatedProfessionDetected?: string;
    recommendedTrackTitle?: string;
    durationLabel?: string;
    whyBestFit?: string;
    outcomes?: string[];
    certificateNote?: string;
    solutionDirective?: string;
    deals?: SmartLearningRecommendedDeal[];
  };
}

export interface IdeaVerdictDimension {
  score: number;
  label: { en: string; roman: string };
  note: { en: string; roman: string };
}

export interface IdeaVerdictSnapshot {
  score?: number;
  status?: string;
  dimensions: Record<string, IdeaVerdictDimension>;
  generatedAt?: string;
}

export interface DualLanguageIntelligenceReport {
  mode: 'idea' | 'career';
  generatedAt: string;
  model: string;
  aiGenerated: boolean;
  aiError?: string;
  ideaVerdict?: IdeaVerdictSnapshot;
  ideaReport?: {
    english: IdeaEightModuleLangContent;
    romanUrdu: IdeaEightModuleLangContent;
  };
  careerReport?: {
    english: CareerEightModuleLangContent;
    romanUrdu: CareerEightModuleLangContent;
  };
}
