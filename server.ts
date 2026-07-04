import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { maskVaultForAPI } from './src/lib/privacyMask';

let aiInstance: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is required. Please add it in Settings > Secrets.');
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: {
    model: string;
    contents: string;
    config?: any;
  }
): Promise<any> {
  // Try gemini-3.1-flash-lite first because gemini-3.5-flash has very low daily quota limit (20 requests/day) on free tiers.
  const modelsToTry = [
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash'
  ];
  
  // If the user requested a specific model (that is not in our list), prepend it
  if (params.model && !modelsToTry.includes(params.model)) {
    modelsToTry.unshift(params.model);
  } else if (params.model && params.model !== modelsToTry[0]) {
    // If the requested model is in our list, move it to the front of the list to respect user's requested preference
    const idx = modelsToTry.indexOf(params.model);
    if (idx > -1) {
      modelsToTry.splice(idx, 1);
      modelsToTry.unshift(params.model);
    }
  }

  let lastError: any = null;

  for (const model of modelsToTry) {
    let attempt = 0;
    const maxRetries = 2;
    while (attempt < maxRetries) {
      try {
        console.log(`[GenAI] Requesting model: ${model} (attempt ${attempt + 1}/${maxRetries})`);
        return await ai.models.generateContent({
          model: model,
          contents: params.contents,
          config: params.config,
        });
      } catch (error: any) {
        lastError = error;
        const errorMsg = error?.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
        console.log(`[GenAI] Model ${model} attempt ${attempt + 1} issue: ${errorMsg.substring(0, 150)}`);
        
        attempt++;
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }
    console.log(`[GenAI] Model ${model} unavailable or overloaded. Trying next candidate...`);
  }

  throw lastError || new Error("All generative models exhausted.");
}

const vaultSchema = `{
  "flaggedBulletsForMetrics": [],
  "vault": {
    "personal": { "fullName": "", "email": "", "phone": "", "location": "", "linkedIn": "", "portfolio": "", "headline": "" },
    "executiveSummary": "",
    "coreSkills": {
      "technical": [],
      "tools": [],
      "methodologies": [],
      "softSkills": [],
      "certifications": [{ "name": "", "issuer": "", "year": "" }]
    },
    "experience": [{
      "id": "exp_1",
      "company": "",
      "role": "",
      "startDate": "",
      "endDate": "",
      "industry": "",
      "bullets": [{
        "id": "b_1_1",
        "raw": "",
        "xyzFormatted": "",
        "metrics": [],
        "skills": []
      }]
    }],
    "education": [{ "institution": "", "qualification": "", "field": "", "year": "", "achievements": [] }],
    "projects": [{ "id": "proj_1", "title": "", "description": "", "outcomes": [], "techStack": [], "year": "" }],
    "metaProfile": {
      "targetRoles": [],
      "targetIndustries": [],
      "seniorityLevel": "",
      "workPreference": "",
      "noticePeriod": ""
    }
  }
}`;

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser middleware with limits
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // API Route - Health Check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'AI Resume Engine Backend' });
  });

  // API Route - Parse CV
  app.post('/api/parse-cv', async (req, res) => {
    try {
      const { rawText } = req.body;
      if (!rawText) {
        return res.status(400).send('rawText is required');
      }

      const ai = getAI();
      const systemPrompt = `You are an expert career data analyst. Extract all professional information from a CV and return it as structured JSON. You are meticulous and never invent information not present in the source text.

For every experience bullet, also produce an "xyzFormatted" version using strict X-Y-Z syntax: "Accomplished [X] as measured by [Y] by executing [Z]". If a bullet lacks quantitative metrics, add its id to the top-level "flaggedBulletsForMetrics" array.

Rules:
- Never invent job titles, companies, dates, or certifications
- Fill all string fields with "" if not found — never null
- Fill all array fields with [] if nothing found
- Generate unique ids: exp_1, exp_2... for experiences; b_1_1, b_1_2... for bullets; proj_1... for projects
- Infer reasonable values for metaProfile fields from career trajectory
- Return ONLY valid JSON. No markdown. No preamble. No explanation.`;

      const userPrompt = `Parse this CV and return a JSON object matching exactly this schema:

${vaultSchema}

CV TEXT:
${rawText.substring(0, 12000)}`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
        },
      });

      const text = response.text || '{}';
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error('parse-cv error:', error);
      res.status(500).send(error.message || 'Error parsing CV');
    }
  });

  // API Route - Reformat Bullet
  app.post('/api/reformat-bullet', async (req, res) => {
    try {
      const { rawBullet, userContext } = req.body;
      const ai = getAI();
      const systemPrompt = `You are a senior executive resume writer. Rewrite a bullet point using strict X-Y-Z syntax: "Accomplished [X] as measured by [Y] by executing [Z]". Be specific, dynamic, and metric-led. Return ONLY the rewritten bullet — no quotes, no explanation, no extra text.`;
      const userPrompt = `Original bullet: "${rawBullet}"
Additional context from the candidate: "${userContext}"

Rewrite this as a single X-Y-Z formatted achievement bullet. Use the additional context to insert a measurable result. Keep it under 25 words.`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: { systemInstruction: systemPrompt },
      });
      res.json(response.text?.trim() || '');
    } catch (error: any) {
      console.error('reformat-bullet error:', error);
      res.status(500).send(error.message || 'Error reformatting bullet');
    }
  });

  // API Route - Reformat Bullet Direct
  app.post('/api/reformat-bullet-direct', async (req, res) => {
    try {
      const { rawBullet } = req.body;
      const ai = getAI();
      const systemPrompt = `You are a senior executive resume writer. Rewrite a bullet point using strict X-Y-Z syntax: "Accomplished [X] as measured by [Y] by executing [Z]". Be specific, dynamic, and metric-led. If no explicit metrics are in the original bullet, estimate realistic professional impact metrics. Return ONLY the rewritten bullet — no quotes, no explanation, no extra text.`;
      const userPrompt = `Original bullet: "${rawBullet}"

Rewrite this as a single X-Y-Z formatted achievement bullet. Estimating realistic professional impact metrics and results. Keep it under 25 words.`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: { systemInstruction: systemPrompt },
      });
      res.json(response.text?.trim() || '');
    } catch (error: any) {
      console.error('reformat-bullet-direct error:', error);
      res.status(500).send(error.message || 'Error reformatting bullet');
    }
  });

  // API Route - Reformat Bullet XYZ
  app.post('/api/reformat-bullet-xyz', async (req, res) => {
    try {
      const { rawBullet, action, measurement, outcome } = req.body;
      const ai = getAI();
      const systemPrompt = `You are a senior executive resume writer. Rewrite a bullet point using strict X-Y-Z syntax: "Accomplished [X] as measured by [Y] by executing [Z]". Be specific, dynamic, and metric-led. Return ONLY the rewritten bullet — no quotes, no explanation, no extra text.`;
      const userPrompt = `Original bullet: "${rawBullet}"
Action (X): "${action}"
Measurement (Y): "${measurement}"
Outcome/Method (Z): "${outcome}"

Rewrite this as a single X-Y-Z formatted achievement bullet combining the inputs. Keep it under 25 words.`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: { systemInstruction: systemPrompt },
      });
      res.json(response.text?.trim() || '');
    } catch (error: any) {
      console.error('reformat-bullet-xyz error:', error);
      res.status(500).send(error.message || 'Error reformatting bullet');
    }
  });

  // API Route - Analyse Job
  app.post('/api/analyse-job', async (req, res) => {
    try {
      const { jobDescription } = req.body;
      if (!jobDescription) {
        return res.status(400).send('jobDescription is required');
      }

      const ai = getAI();
      const systemPrompt = `You are an expert ATS analyst and talent acquisition specialist. Analyse job descriptions precisely to extract the exact signal words, technical requirements, and cultural cues that an ATS or hiring manager would weight highest. Return ONLY valid JSON. No markdown.`;
      const userPrompt = `Analyse this job description and return a JSON object with exactly these keys:
{
  "job_title": "",
  "company_name": "",
  "core_keywords": [],
  "technical_requirements": [],
  "soft_requirements": [],
  "seniority_signals": "",
  "ats_persona": "",
  "priority_themes": []
}

Notes:
- core_keywords: exact linguistic tokens used for ATS tracking (8–12 items)
- technical_requirements: specific tools, platforms, frameworks, certifications (up to 10)
- soft_requirements: leadership, culture, behavioural traits (up to 6)
- ats_persona: one of "legacy", "modern", or "unknown" — inferred from posting style and company size signals
- priority_themes: top 5 strategic priorities the role exists to serve

Job Description:
${jobDescription.substring(0, 8000)}`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
        },
      });

      const text = response.text || '{}';
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error('analyse-job error:', error);
      res.status(500).send(error.message || 'Error analysing job');
    }
  });

  // API Route - Tailor Resume
  app.post('/api/tailor-resume', async (req, res) => {
    try {
      const { vault, jobAnalysis, atsPersona } = req.body;
      if (!vault || !jobAnalysis) {
        return res.status(400).send('vault and jobAnalysis are required');
      }

      const masked = maskVaultForAPI(vault);
      const ai = getAI();
      const systemPrompt = `You are a senior executive resume writer specialising in semantic alignment for ATS optimisation. You NEVER invent achievements, roles, certifications, or metrics. You ONLY recontextualise real, documented achievements using job-specific language and terminology.

Every bullet you output MUST use strict X-Y-Z format: "Accomplished [X] as measured by [Y] by executing [Z]". No passive voice. No "Responsible for..." constructions. No vague claims.

Return ONLY valid JSON. No markdown. No preamble.`;

      const personaInstructions: Record<string, string> = {
        legacy: 'ATS Persona: LEGACY (Taleo/SuccessFactors/SAP). Prioritise keyword repetition density, standard section naming (EXPERIENCE, EDUCATION, SKILLS), no special characters or symbols in bullets, plain flat structure.',
        modern: 'ATS Persona: MODERN (Greenhouse/Lever/Ashby). Permit nuanced language, project-forward framing, clean structural variety. Prioritise narrative coherence and impact storytelling.',
        universal: 'ATS Persona: UNIVERSAL SAFE. Balanced approach — standard section naming, moderate keyword density, clean single-column logic. Optimised for unknown target systems.',
      };

      const userPrompt = `Given this candidate's Master Data Vault:
${JSON.stringify(masked, null, 2).substring(0, 6000)}

And this job analysis:
${JSON.stringify(jobAnalysis, null, 2)}

${personaInstructions[atsPersona] ?? personaInstructions.universal}

Produce a tailored resume JSON matching this exact structure:
{
  "tailored_summary": "",
  "selected_experience": [
    {
      "company": "",
      "role": "",
      "startDate": "",
      "endDate": "",
      "bullets": []
    }
  ],
  "selected_skills": {
    "technical": [],
    "tools": [],
    "methodologies": []
  },
  "selected_projects": [
    {
      "title": "",
      "description": "",
      "outcomes": []
    }
  ],
  "ats_keywords_used": [],
  "compliance_score": 0,
  "impact_score": 0
}

Rules:
- tailored_summary: 3 sentences max. Mirror job language. Anchor every claim in vault data.
- Select the 3 most relevant roles from the vault
- For each selected role, output the 5 most impactful bullets — rewritten in X-Y-Z format using job terminology where semantically accurate
- selected_skills: pull from vault, ordered by relevance to core_keywords (8 items max per category)
- selected_projects: top 2 most relevant projects from the vault
- ats_keywords_used: list the core_keywords you successfully embedded
- compliance_score (0–100): estimate ATS parse compatibility for the target persona
- impact_score (0–100): estimate human engagement quality of the output`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
        },
      });

      const text = response.text || '{}';
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error('tailor-resume error:', error);
      res.status(500).send(error.message || 'Error tailoring resume');
    }
  });

  // API Route - Generate Cover Letter
  app.post('/api/generate-cover-letter', async (req, res) => {
    try {
      const { tailoredResume, jobAnalysis, personal } = req.body;
      if (!tailoredResume || !jobAnalysis || !personal) {
        return res.status(400).send('Missing required context for cover letter');
      }

      const ai = getAI();
      const systemPrompt = `You are an elite career coach and ghostwriter who writes cover letters for senior professionals. Your letters are confident, specific, and never use filler phrases. You never open with "I am writing to apply for...". You write the way the candidate would think — not the way a template sounds. Plain text only. No markdown.`;
      const userPrompt = `Write a 3-paragraph cover letter using this context:

Candidate: ${personal.fullName}, ${personal.headline}
Job Target: ${jobAnalysis.job_title} at ${jobAnalysis.company_name || 'the company'}
Priority themes from the role: ${jobAnalysis.priority_themes.join(', ')}
Most relevant experience: ${tailoredResume.selected_experience[0]?.company} — ${tailoredResume.selected_experience[0]?.role}
Top two achievements:
1. ${tailoredResume.selected_experience[0]?.bullets[0] ?? ''}
2. ${tailoredResume.selected_experience[0]?.bullets[1] ?? ''}
Tailored summary: ${tailoredResume.tailored_summary}

Structure:
- Paragraph 1 (Hook, 2–3 sentences): Open with a bold, specific observation connecting the candidate's career thesis to a real challenge or opportunity the target company is facing. Infer the challenge from the job description's priority themes. No pleasantries.
- Paragraph 2 (Evidence, 3–4 sentences): Reference exactly 2 achievements from the bullets above in X-Y-Z format. Name the company context. Be concrete.
- Paragraph 3 (Close, 2 sentences): Express alignment with one specific priority theme. End with a direct, confident call to action — no "I hope to hear from you" softness.

Tone: Match the ATS persona "${jobAnalysis.ats_persona}" — legacy = formal and precise; modern = direct and energetic; unknown = professional confidence.

Output plain text only. No markdown, no bullet points, no headers.`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: { systemInstruction: systemPrompt },
      });
      res.json(response.text?.trim() || '');
    } catch (error: any) {
      console.error('generate-cover-letter error:', error);
      res.status(500).send(error.message || 'Error generating cover letter');
    }
  });

  // API Route - Generate Cheat Sheet
  app.post('/api/generate-cheat-sheet', async (req, res) => {
    try {
      const { tailoredResume, jobAnalysis } = req.body;
      if (!tailoredResume || !jobAnalysis) {
        return res.status(400).send('tailoredResume and jobAnalysis are required');
      }

      const ai = getAI();
      const systemPrompt = `You are a senior executive coach who preps candidates for high-stakes interviews. You are direct, specific, and give actionable intelligence — not generic advice. Return ONLY valid JSON. No markdown.`;
      const userPrompt = `Generate an interview prep cheat sheet using:

Job Analysis: ${JSON.stringify(jobAnalysis)}
Selected Experience: ${JSON.stringify(tailoredResume.selected_experience.slice(0, 3))}

Return this exact JSON structure:
{
  "probable_questions": [],
  "best_stories": [
    {
      "question_type": "",
      "project_or_role": "",
      "talking_points": []
    }
  ],
  "company_intel_signals": []
}

Rules:
- probable_questions: 5 specific behavioural questions derived from soft_requirements and priority_themes. Frame them exactly as an interviewer would ask.
- best_stories: For each question type, recommend the best experience from selected_experience to anchor the STAR response. Include 3 concrete talking points per story.
- company_intel_signals: 4 intelligence-led talking points the candidate can use to signal cultural alignment — inferred from the job description's tone, language, and stated priorities. Be specific, not generic.`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
        },
      });

      const text = response.text || '{}';
      res.json(JSON.parse(text));
    } catch (error: any) {
      console.error('generate-cheat-sheet error:', error);
      res.status(500).send(error.message || 'Error generating cheat sheet');
    }
  });

  // Serve static frontend assets or use Vite Dev Server
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
