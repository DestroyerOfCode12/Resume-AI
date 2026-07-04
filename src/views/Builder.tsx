import React, { useState } from 'react';
import { useAppStore, ATSPersona } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { analyseJob, tailorResume } from '../lib/geminiApi';
import { ResumePreview } from '../components/builder/ResumePreview';
import { Zap, Sparkles, Link, AlignLeft, AlertCircle, RefreshCw, CheckCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Builder: React.FC = () => {
  const {
    vault,
    jobDescription,
    setJobDescription,
    jobUrl,
    setJobUrl,
    jobAnalysis,
    setJobAnalysis,
    atsPersona,
    setAtsPersona,
    setTailoredResume,
    isGenerating,
    generatingStep,
    setIsGenerating,
    setGeneratingStep,
    setActiveView,
  } = useAppStore();

  const { showToast } = useToastStore();
  const [activeTab, setActiveTab] = useState<'url' | 'paste'>('paste');
  const [fetchFailed, setFetchFailed] = useState(false);
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);

  // Word and character counts
  const wordCount = jobDescription ? jobDescription.trim().split(/\s+/).filter(Boolean).length : 0;
  const charCount = jobDescription ? jobDescription.length : 0;

  const fetchJobFromURL = async (url: string) => {
    if (!url.trim()) {
      showToast('Please enter a valid job URL', 'info');
      return;
    }
    setIsFetchingUrl(true);
    setFetchFailed(false);
    try {
      const response = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
      if (!response.ok) throw new Error('CORS fetch failure');
      
      const data = await response.json();
      const parser = new DOMParser();
      const doc = parser.parseFromString(data.contents, 'text/html');
      
      // Clean page tags
      doc.querySelectorAll('script, style, nav, header, footer, noscript').forEach((el) => el.remove());
      const text = doc.body?.innerText ?? doc.body?.textContent ?? '';
      const cleanedText = text.replace(/\s+/g, ' ').trim();
      
      if (cleanedText.length < 50) {
        throw new Error('Too little content fetched');
      }

      setJobDescription(cleanedText.substring(0, 6000));
      setActiveTab('paste');
      showToast('Successfully extracted job details! Review below.', 'success');
    } catch (err) {
      console.error(err);
      setActiveTab('paste');
      setFetchFailed(true);
      showToast('URL fetch blocked by host — please copy & paste below.', 'info');
    } finally {
      setIsFetchingUrl(false);
    }
  };

  const runTailoringPipeline = async () => {
    if (!vault) {
      showToast('Please import and activate your master vault in the dashboard first.', 'info');
      return;
    }
    if (!jobDescription || jobDescription.trim().length < 20) {
      showToast('Please paste a substantial job description to align keywords.', 'info');
      return;
    }

    setIsGenerating(true);
    setGeneratingStep('analysing');

    try {
      // Step 1: Analysing
      const analysis = await analyseJob(jobDescription);
      setJobAnalysis(analysis);

      // Step 2: Mapping
      setGeneratingStep('mapping');
      await new Promise((r) => setTimeout(r, 600));

      // Step 3: Enforcing achievement syntax
      setGeneratingStep('reformatting');
      const tailored = await tailorResume(vault, analysis, atsPersona);
      setTailoredResume(tailored);

      // Step 4: Scoring
      setGeneratingStep('scoring');
      await new Promise((r) => setTimeout(r, 600));

      showToast('Resume compiled and tailored with metric depth!', 'success');
      setActiveView('outputs');
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Tailoring failed — verify your API key or network status.', 'error');
    } finally {
      setIsGenerating(false);
      setGeneratingStep('');
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-[#0D0F17] h-full">
      
      {/* LEFT PANEL: Job targeting controls */}
      <div className="w-full lg:w-[420px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#252A3D] bg-[#0D0F17] flex flex-col justify-between h-auto lg:h-full overflow-y-auto">
        <div className="p-6 space-y-6">
          <div>
            <span className="px-2 py-0.5 bg-[#6366F1]/10 rounded text-[9px] text-[#818CF8] font-bold uppercase tracking-wider mb-2 inline-block">
              Engine Room
            </span>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <Zap className="w-5.5 h-5.5 text-[#6366F1]" />
              Tailoring Pipeline
            </h1>
            <p className="text-[#94A3B8] text-[11px] mt-1 leading-relaxed">
              Target role criteria and keywords will be mapped directly to your Master Vault experience ledger.
            </p>
          </div>

          {/* Job Source Tabs */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-[#818CF8] uppercase tracking-wider">
              Step 1: Input Job Target
            </span>

            <div className="flex bg-[#141720] border border-[#252A3D] p-1 rounded-xl text-xs">
              <button
                onClick={() => setActiveTab('paste')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-bold transition-all ${
                  activeTab === 'paste' ? 'bg-[#1C2030] text-white border border-[#252A3D]/80' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <AlignLeft className="w-3.5 h-3.5" />
                Paste Posting
              </button>
              <button
                onClick={() => setActiveTab('url')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg font-bold transition-all ${
                  activeTab === 'url' ? 'bg-[#1C2030] text-white border border-[#252A3D]/80' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Link className="w-3.5 h-3.5" />
                Job URL Fetcher
              </button>
            </div>

            {/* URL Input Form */}
            {activeTab === 'url' && (
              <div className="space-y-2.5 animate-in fade-in duration-200">
                <p className="text-[10px] text-[#94A3B8] leading-normal">
                  Our crawler will bypass client scripts and fetch the core job text directly:
                </p>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={jobUrl}
                    onChange={(e) => setJobUrl(e.target.value)}
                    placeholder="https://jobs.lever.co/company/abc-123..."
                    className="flex-1 bg-[#141720] border border-[#252A3D] rounded-lg px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/40 focus:outline-none focus:border-[#6366F1]"
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    isLoading={isFetchingUrl}
                    onClick={() => fetchJobFromURL(jobUrl)}
                    className="shrink-0"
                  >
                    Fetch
                  </Button>
                </div>
              </div>
            )}

            {/* Paste Form */}
            {activeTab === 'paste' && (
              <div className="space-y-2 animate-in fade-in duration-200">
                {fetchFailed && (
                  <div className="flex items-start gap-2 bg-[#F59E0B]/5 border border-[#F59E0B]/10 rounded-xl p-3 text-[#F59E0B] text-[10px] leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      URL blocked or secure. Please paste the job details directly into the ledger console below:
                    </span>
                  </div>
                )}
                <div className="relative">
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the target role description, key requirements, tech stack details, or expectations ledger here..."
                    className="w-full bg-[#141720] border border-[#252A3D] text-[#F1F5F9] text-xs p-3 rounded-xl focus:outline-none focus:border-[#6366F1] font-sans placeholder-[#94A3B8]/30 resize-none min-h-[280px]"
                    maxLength={10000}
                  />
                  <div className="absolute bottom-3 right-3 text-[9px] font-mono text-[#94A3B8]/50 flex gap-2">
                    <span>{wordCount} words</span>
                    <span>|</span>
                    <span>{charCount} chars</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ATS Persona Dropdown */}
          <div className="space-y-3 pt-2">
            <span className="text-[10px] font-bold text-[#818CF8] uppercase tracking-wider block">
              Step 2: Configuration
            </span>
            <div className="space-y-1.5">
              <label className="text-[11px] text-[#94A3B8] font-medium">Target ATS Persona</label>
              <select
                value={atsPersona}
                onChange={(e) => setAtsPersona(e.target.value as ATSPersona)}
                className="w-full bg-[#141720] border border-[#252A3D] text-[#F1F5F9] text-xs px-3 py-2.5 rounded-lg focus:outline-none focus:border-[#6366F1] font-semibold"
              >
                <option value="universal">Universal Safe (Balanced parsing & density)</option>
                <option value="legacy">Legacy Enterprise (Taleo, SAP, SuccessFactors)</option>
                <option value="modern">Modern Agile (Greenhouse, Lever, Ashby)</option>
              </select>
            </div>
          </div>

          {/* Generate Button and checklist progress */}
          <div className="pt-4 border-t border-[#252A3D] space-y-4">
            <Button
              variant="primary"
              className="w-full py-3 text-xs font-bold"
              disabled={isGenerating || !jobDescription}
              onClick={runTailoringPipeline}
            >
              {isGenerating ? 'Compiling Alignment...' : 'Tailor My Resume →'}
            </Button>

            {/* Checklist Step Progress Tracker */}
            {isGenerating && (
              <div className="p-4 border border-[#252A3D] bg-[#0D0F17]/50 rounded-xl space-y-2.5 text-xs animate-in fade-in duration-300">
                {[
                  { key: 'analysing', label: 'Analysing job requirements...' },
                  { key: 'mapping', label: 'Mapping experience records...' },
                  { key: 'reformatting', label: 'Enforcing achievement syntax...' },
                  { key: 'scoring', label: 'Scoring compliance depth...' },
                ].map((stepItem) => {
                  const stepsOrder = ['analysing', 'mapping', 'reformatting', 'scoring'];
                  const currentStepIndex = stepsOrder.indexOf(generatingStep);
                  const stepIndex = stepsOrder.indexOf(stepItem.key);
                  const isCompleted = stepIndex < currentStepIndex;
                  const isActive = stepItem.key === generatingStep;

                  return (
                    <div key={stepItem.key} className="flex items-center gap-3">
                      {isCompleted ? (
                        <div className="w-3.5 h-3.5 bg-[#10B981]/10 rounded-full flex items-center justify-center text-[#10B981]">
                          <CheckCircle className="w-3.5 h-3.5" />
                        </div>
                      ) : isActive ? (
                        <div className="w-3.5 h-3.5 border-2 border-t-transparent border-[#6366F1] rounded-full animate-spin shrink-0" />
                      ) : (
                        <div className="w-3.5 h-3.5 rounded-full border border-[#252A3D]" />
                      )}
                      <span
                        className={
                          isCompleted
                            ? 'text-[#10B981] font-medium'
                            : isActive
                            ? 'text-[#818CF8] font-bold'
                            : 'text-[#94A3B8]/40'
                        }
                      >
                        {stepItem.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Locked status banner */}
        <div className="p-4 border-t border-[#252A3D] bg-[#141720]/10 flex items-center justify-between text-[10px] font-semibold text-[#94A3B8]">
          <span className="flex items-center gap-1.5 text-[#10B981]">
            <span className="w-1.5 h-1.5 bg-[#10B981] rounded-full animate-pulse" />
            Workspace Active
          </span>
          <span className="font-mono">V2.4.0 (Gemini)</span>
        </div>
      </div>

      {/* RIGHT PANEL: Live Resume A4 Preview (flex-1) */}
      <div className="flex-1 bg-[#090A0F] h-auto lg:h-full overflow-y-auto lg:overflow-hidden flex flex-col justify-start">
        <ResumePreview />
      </div>
    </div>
  );
};
