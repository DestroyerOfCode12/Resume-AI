import { MasterVault, JobAnalysis, TailoredResume } from '../types/vault';

// Helper to make POST requests to our Express backend proxy
async function fetchServer<T>(endpoint: string, body: any): Promise<T> {
  const response = await fetch(`/api${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Backend Service error: ${response.status}`);
  }

  return response.json();
}

export async function parseCV(rawText: string): Promise<{
  vault: MasterVault;
  flaggedBulletsForMetrics: string[];
}> {
  return fetchServer<{ vault: MasterVault; flaggedBulletsForMetrics: string[] }>('/parse-cv', { rawText });
}

export async function reformatBullet(rawBullet: string, userContext: string): Promise<string> {
  return fetchServer<string>('/reformat-bullet', { rawBullet, userContext });
}

export async function reformatBulletDirect(rawBullet: string): Promise<string> {
  return fetchServer<string>('/reformat-bullet-direct', { rawBullet });
}

export async function reformatBulletXYZ(
  rawBullet: string,
  action: string,
  measurement: string,
  outcome: string
): Promise<string> {
  return fetchServer<string>('/reformat-bullet-xyz', { rawBullet, action, measurement, outcome });
}

export async function reformatBulletRaw(rawBullet: string): Promise<string> {
  return fetchServer<string>('/reformat-bullet-direct', { rawBullet });
}

export async function analyseJob(jobDescription: string): Promise<JobAnalysis> {
  return fetchServer<JobAnalysis>('/analyse-job', { jobDescription });
}

export async function tailorResume(
  vault: MasterVault,
  jobAnalysis: JobAnalysis,
  atsPersona: string
): Promise<TailoredResume> {
  return fetchServer<TailoredResume>('/tailor-resume', { vault, jobAnalysis, atsPersona });
}

export async function generateCoverLetter(
  tailoredResume: TailoredResume,
  jobAnalysis: JobAnalysis,
  personal: MasterVault['personal']
): Promise<string> {
  return fetchServer<string>('/generate-cover-letter', { tailoredResume, jobAnalysis, personal });
}

export async function generateCheatSheet(
  tailoredResume: TailoredResume,
  jobAnalysis: JobAnalysis
): Promise<{ probable_questions: string[]; best_stories: any[]; company_intel_signals: string[] }> {
  return fetchServer<{ probable_questions: string[]; best_stories: any[]; company_intel_signals: string[] }>(
    '/generate-cheat-sheet',
    { tailoredResume, jobAnalysis }
  );
}
