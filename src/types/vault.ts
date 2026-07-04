export interface VaultBullet {
  id: string;
  raw: string;
  xyzFormatted: string;
  metrics: string[];
  skills: string[];
}

export interface VaultExperience {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  industry: string;
  bullets: VaultBullet[];
}

export interface MasterVault {
  personal: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedIn: string;
    portfolio: string;
    headline: string;
  };
  executiveSummary: string;
  coreSkills: {
    technical: string[];
    tools: string[];
    methodologies: string[];
    softSkills: string[];
    certifications: { name: string; issuer: string; year: string }[];
  };
  experience: VaultExperience[];
  education: {
    institution: string;
    qualification: string;
    field: string;
    year: string;
    achievements: string[];
  }[];
  projects: {
    id: string;
    title: string;
    description: string;
    outcomes: string[];
    techStack: string[];
    year: string;
  }[];
  metaProfile: {
    targetRoles: string[];
    targetIndustries: string[];
    seniorityLevel: string;
    workPreference: string;
    noticePeriod: string;
  };
}

export interface JobAnalysis {
  job_title: string;
  company_name: string;
  core_keywords: string[];
  technical_requirements: string[];
  soft_requirements: string[];
  seniority_signals: string;
  ats_persona: string;
  priority_themes: string[];
}

export interface DetailedCategoryScore {
  score: number;
  reason: string;
  suggestions: { insteadOf: string; recommend: string }[];
}

export interface DetailedResumeScore {
  overall: number;
  atsCompatibility: DetailedCategoryScore;
  impactStatements: DetailedCategoryScore;
  formatting: DetailedCategoryScore;
  readability: DetailedCategoryScore;
  keywordOptimization: DetailedCategoryScore;
  professionalSummary: DetailedCategoryScore;
  experienceQuality: DetailedCategoryScore;
  education: DetailedCategoryScore;
  skillsSection: DetailedCategoryScore;
  achievements: DetailedCategoryScore;
}

export interface ATSChecklistItem {
  label: string;
  status: 'green' | 'yellow' | 'red';
  description: string;
  howToFix: string;
}

export interface ATSReport {
  isAtsFriendly: boolean;
  checklist: {
    fontIssues: ATSChecklistItem;
    tablesDetected: ATSChecklistItem;
    headers: ATSChecklistItem;
    columns: ATSChecklistItem;
    graphics: ATSChecklistItem;
    contactInfo: ATSChecklistItem;
    missingSections: ATSChecklistItem;
    fileParsingRisk: ATSChecklistItem;
  };
}

export interface JobMatchDetails {
  overallMatch: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  experienceMatch: number;
  educationMatch: number;
  softSkillsMatch: number;
  technicalSkillsMatch: number;
  industryExperienceMatch: number;
  confidenceScore: number;
  recommendations: { keyword: string; recommendedImpact: string; scoreIncrease: number }[];
}

export interface BulletDiff {
  originalId: string;
  role: string;
  company: string;
  originalText: string;
  tailoredText: string;
  addedText: string[];
  removedText: string[];
  modifiedText: string[];
  explanation: string;
}

export interface ResumeDifference {
  bullets: BulletDiff[];
}

export interface ApplicationPackage {
  atsResume: TailoredResume;
  coverLetter: string;
  professionalSummary: string;
  linkedinAbout: string;
  shortBio: string;
  elevatorPitch: string;
  salaryTips: string[];
  companyResearch: string;
  firstInterviewChecklist: string[];
}

export interface STARAnswer {
  situation: string;
  task: string;
  action: string;
  result: string;
}

export interface InterviewQuestionPrep {
  question: string;
  whyTheyAsk: string;
  sampleAnswer: string;
  starResponse: STARAnswer;
  mistakesToAvoid: string[];
  confidenceTips: string;
}

export interface SavedResumeVersion {
  id: string;
  name: string;
  vault: MasterVault;
  detailedScore: DetailedResumeScore;
  atsReport: ATSReport;
  createdAt: string;
}

export interface FeedbackResponse {
  id: string;
  uid: string;
  email: string;
  rating: number; // 1-5 stars
  isGeneratedBetter: boolean;
  wouldRecommend: boolean;
  suggestions: string;
  createdAt: string;
}

export interface PilotAnalytics {
  uploads: number;
  completionRate: number;
  dropOffRate: number;
  avgResumeScore: number;
  avgJobMatch: number;
  mostCommonMissingSkills: string[];
  mostCommonResumeProblems: string[];
  downloadsCount: number;
  avgTimeSpent: number; // in seconds
  userSatisfaction: number; // 0-100% or avg stars
}

export interface HistoricalApplication {
  id: string;
  jobTitle: string;
  company: string;
  date: string;
  matchScore: number;
  atsPersona: string;
  jobAnalysis: JobAnalysis;
  jobMatch: JobMatchDetails;
  package: ApplicationPackage;
  interviewPrep: InterviewQuestionPrep[];
}

export interface TailoredResume {
  tailored_summary: string;
  selected_experience: {
    company: string;
    role: string;
    startDate: string;
    endDate: string;
    bullets: string[];
  }[];
  selected_skills: {
    technical: string[];
    tools: string[];
    methodologies: string[];
  };
  selected_projects: {
    title: string;
    description: string;
    outcomes: string[];
  }[];
  ats_keywords_used: string[];
  compliance_score: number;
  impact_score: number;
}
