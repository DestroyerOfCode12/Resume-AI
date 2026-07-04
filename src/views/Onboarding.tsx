import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { parseCV, reformatBullet } from '../lib/geminiApi';
import { extractTextFromFile } from '../lib/fileParser';
import { MasterVault, VaultExperience, VaultBullet } from '../types/vault';
import { SAMPLE_VAULT } from '../lib/sampleData';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { TagInput } from '../components/ui/TagInput';
import { Button } from '../components/ui/Button';
import {
  Upload,
  FileText,
  Layers,
  Network,
  CheckCircle,
  Sparkles,
  Pencil,
  Plus,
  Trash,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Briefcase,
  GraduationCap,
  Award,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';

export const Onboarding: React.FC = () => {
  const { setVault, setActiveView } = useAppStore();
  const { showToast } = useToastStore();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Local draft state of the vault
  const [draftVault, setDraftVault] = useState<MasterVault | null>(null);

  // Step 1 states
  const [dragActive, setDragActive] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parsingStep, setParsingStep] = useState(0);
  const [parsingDone, setParsingDone] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFileSize, setUploadedFileSize] = useState('');

  // Step 2 states - Flagged bullets metrics interview
  const [flaggedBulletIds, setFlaggedBulletIds] = useState<string[]>([]);
  const [interviewInputs, setInterviewInputs] = useState<Record<string, string>>({});
  const [refinedBullets, setRefinedBullets] = useState<Record<string, string>>({});
  const [loadingRefine, setLoadingRefine] = useState<Record<string, boolean>>({});
  const [isBulkRefining, setIsBulkRefining] = useState(false);

  // Accordion states for Step 3
  const [openAccordion, setOpenAccordion] = useState({
    career: true,
    skills: true,
    projects: true,
  });

  // Calculation formulas for Scores
  const calculateScores = (v: MasterVault | null) => {
    if (!v) return { atsScore: 0, impactScore: 0 };

    // ATS Readiness Score: calculate percentage of non-empty string fields
    let filledStringFields = 0;
    let totalStringFields = 0;

    const checkString = (str: string) => {
      totalStringFields++;
      if (str && str.trim().length > 0) filledStringFields++;
    };

    checkString(v.personal.fullName);
    checkString(v.personal.email);
    checkString(v.personal.phone);
    checkString(v.personal.location);
    checkString(v.personal.headline);
    checkString(v.executiveSummary);
    checkString(v.metaProfile.noticePeriod);
    checkString(v.metaProfile.seniorityLevel);
    checkString(v.metaProfile.workPreference);

    // Arrays completeness
    totalStringFields += 5;
    if (v.coreSkills.technical.length > 0) filledStringFields++;
    if (v.coreSkills.tools.length > 0) filledStringFields++;
    if (v.coreSkills.methodologies.length > 0) filledStringFields++;
    if (v.metaProfile.targetRoles.length > 0) filledStringFields++;
    if (v.metaProfile.targetIndustries.length > 0) filledStringFields++;

    // Experience timeline filled completeness
    totalStringFields += 2;
    if (v.experience.length > 0) filledStringFields++;
    if (v.education.length > 0) filledStringFields++;

    const atsScore = Math.min(100, Math.round((filledStringFields / totalStringFields) * 100));

    // Impact Depth Score: % of bullets with non-empty, robust metrics or XYZ formatted sentences
    let totalBullets = 0;
    let bulletsWithXYZ = 0;

    v.experience.forEach((exp) => {
      exp.bullets.forEach((b) => {
        totalBullets++;
        // If bullet contains XYZ formatting (meaning contains metrics and [X] tags or formatted statement)
        if (b.xyzFormatted && b.xyzFormatted.trim().length > 0) {
          bulletsWithXYZ++;
        }
      });
    });

    const impactScore = totalBullets > 0 ? Math.round((bulletsWithXYZ / totalBullets) * 100) : 0;

    return { atsScore, impactScore };
  };

  const scores = calculateScores(draftVault);

  // Step 1: Drag & Drop Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      showToast('File too large — try a smaller version of your CV', 'error');
      return;
    }

    const extension = file.name.split('.').pop()?.toLowerCase();
    if (extension !== 'pdf' && extension !== 'docx' && extension !== 'txt') {
      showToast('Unsupported file type — upload .pdf or .docx', 'error');
      return;
    }

    setUploadedFileName(file.name);
    setUploadedFileSize((file.size / 1024).toFixed(1) + ' KB');
    setIsParsing(true);
    setParsingDone(false);

    try {
      // 1. Reading document...
      setParsingStep(1);
      await new Promise((r) => setTimeout(r, 400));

      // 2. Extracting content...
      setParsingStep(2);
      const rawText = await extractTextFromFile(file);
      await new Promise((r) => setTimeout(r, 400));

      // 3. Mapping with AI...
      setParsingStep(3);
      const result = await parseCV(rawText);

      // 4. Validating completeness...
      setParsingStep(4);
      await new Promise((r) => setTimeout(r, 500));

      const copy = JSON.parse(JSON.stringify(result.vault)) as MasterVault;
      // To showcase the refinement step, clear metric formatting on flagged bullets if not already
      if (result.flaggedBulletsForMetrics && result.flaggedBulletsForMetrics.length > 0) {
        copy.experience.forEach((exp) => {
          exp.bullets.forEach((b) => {
            if (result.flaggedBulletsForMetrics.includes(b.id)) {
              b.xyzFormatted = '';
            }
          });
        });
      }

      setDraftVault(copy);
      setFlaggedBulletIds(result.flaggedBulletsForMetrics || []);
      setParsingDone(true);
      showToast('CV successfully parsed into core vault!', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('Unsupported file type or extraction failed — try a different file', 'error');
    } finally {
      setIsParsing(false);
    }
  };

  // Step 2: Refine bullet using mocked API
  const handleRefineBullet = async (bulletId: string, originalText: string) => {
    const userContext = interviewInputs[bulletId] || '';
    if (!userContext.trim()) {
      showToast('Please supply metric context first.', 'info');
      return;
    }

    setLoadingRefine((prev) => ({ ...prev, [bulletId]: true }));
    try {
      const response = await reformatBullet(originalText, userContext);
      setRefinedBullets((prev) => ({ ...prev, [bulletId]: response }));
      showToast('AI reformatted bullet with metric depth!', 'success');
    } catch (err) {
      showToast('Optimization failed', 'error');
    } finally {
      setLoadingRefine((prev) => ({ ...prev, [bulletId]: false }));
    }
  };

  const handleAcceptRefined = (bulletId: string) => {
    const refinedText = refinedBullets[bulletId];
    if (!refinedText || !draftVault) return;

    // Mutate draft vault bullet
    const updatedExperience = draftVault.experience.map((exp) => {
      const updatedBullets = exp.bullets.map((b) => {
        if (b.id === bulletId) {
          // Extract metrics and skills from text as best effort for mock metrics
          const wordContext = interviewInputs[bulletId] || '';
          return {
            ...b,
            xyzFormatted: refinedText,
            metrics: [...(b.metrics || []), wordContext].filter(Boolean),
          };
        }
        return b;
      });
      return { ...exp, bullets: updatedBullets };
    });

    setDraftVault({
      ...draftVault,
      experience: updatedExperience,
    });

    // Remove from flagged interview list
    setFlaggedBulletIds((prev) => prev.filter((id) => id !== bulletId));
    showToast('Metric optimized and saved to experience ledger!', 'success');
  };

  const handleAutoRefineAll = async () => {
    if (!draftVault || flaggedBulletIds.length === 0) return;
    setIsBulkRefining(true);
    showToast(`Beginning bulk optimization of ${flaggedBulletIds.length} bullets...`, 'info');

    try {
      const results = await Promise.all(
        flaggedBulletIds.map(async (bulletId) => {
          let originalText = '';
          for (const exp of draftVault.experience) {
            const b = exp.bullets.find((bu) => bu.id === bulletId);
            if (b) {
              originalText = b.raw;
              break;
            }
          }

          if (!originalText) return { bulletId, refinedText: null };

          const userContext = interviewInputs[bulletId] || '';
          try {
            // Import and call dynamic APIs from server endpoints
            const { reformatBullet, reformatBulletDirect } = await import('../lib/geminiApi');
            let refinedText = '';
            if (userContext.trim()) {
              refinedText = await reformatBullet(originalText, userContext);
            } else {
              refinedText = await reformatBulletDirect(originalText);
            }
            return { bulletId, refinedText };
          } catch (err) {
            console.error(`Failed to refine bullet ${bulletId}:`, err);
            return { bulletId, refinedText: null };
          }
        })
      );

      let updatedCount = 0;
      const finalExperience = draftVault.experience.map((exp) => {
        const updatedBullets = exp.bullets.map((b) => {
          const result = results.find((r) => r.bulletId === b.id);
          if (result && result.refinedText) {
            updatedCount++;
            const userContext = interviewInputs[b.id] || '';
            return {
              ...b,
              xyzFormatted: result.refinedText,
              metrics: [...(b.metrics || []), userContext].filter(Boolean),
            };
          }
          return b;
        });
        return { ...exp, bullets: updatedBullets };
      });

      setDraftVault({
        ...draftVault,
        experience: finalExperience,
      });

      const failedIds = results.filter((r) => !r.refinedText).map((r) => r.bulletId);
      setFlaggedBulletIds(failedIds);

      if (failedIds.length === 0) {
        showToast(`Successfully optimized all ${updatedCount} achievements!`, 'success');
      } else {
        showToast(`Optimized ${updatedCount} achievements. ${failedIds.length} failed.`, 'info');
      }
    } catch (err) {
      console.error(err);
      showToast('Bulk refinement failed.', 'error');
    } finally {
      setIsBulkRefining(false);
    }
  };

  const handleSkipAllValidations = () => {
    if (!draftVault || flaggedBulletIds.length === 0) return;

    const updatedExperience = draftVault.experience.map((exp) => {
      const updatedBullets = exp.bullets.map((b) => {
        if (flaggedBulletIds.includes(b.id) && (!b.xyzFormatted || !b.xyzFormatted.trim())) {
          return {
            ...b,
            xyzFormatted: b.raw,
          };
        }
        return b;
      });
      return { ...exp, bullets: updatedBullets };
    });

    setDraftVault({
      ...draftVault,
      experience: updatedExperience,
    });

    setFlaggedBulletIds([]);
    showToast('Skipped remaining validations. Original achievement descriptions preserved.', 'info');
  };

  // Step 3 handlers
  const handleMetaFieldChange = (field: string, value: any) => {
    if (!draftVault) return;
    setDraftVault({
      ...draftVault,
      metaProfile: {
        ...draftVault.metaProfile,
        [field]: value,
      },
    });
  };

  const handleSkillsChange = (category: 'technical' | 'tools' | 'methodologies' | 'softSkills', tags: string[]) => {
    if (!draftVault) return;
    setDraftVault({
      ...draftVault,
      coreSkills: {
        ...draftVault.coreSkills,
        [category]: tags,
      },
    });
  };

  // Step 3 Certification row add/delete
  const handleAddCertRow = () => {
    if (!draftVault) return;
    const currentCerts = draftVault.coreSkills.certifications || [];
    setDraftVault({
      ...draftVault,
      coreSkills: {
        ...draftVault.coreSkills,
        certifications: [...currentCerts, { name: '', issuer: '', year: '' }],
      },
    });
  };

  const handleRemoveCertRow = (index: number) => {
    if (!draftVault) return;
    const currentCerts = [...(draftVault.coreSkills.certifications || [])];
    currentCerts.splice(index, 1);
    setDraftVault({
      ...draftVault,
      coreSkills: {
        ...draftVault.coreSkills,
        certifications: currentCerts,
      },
    });
  };

  const handleCertFieldChange = (index: number, field: 'name' | 'issuer' | 'year', value: string) => {
    if (!draftVault) return;
    const currentCerts = [...(draftVault.coreSkills.certifications || [])];
    currentCerts[index] = {
      ...currentCerts[index],
      [field]: value,
    };
    setDraftVault({
      ...draftVault,
      coreSkills: {
        ...draftVault.coreSkills,
        certifications: currentCerts,
      },
    });
  };

  // Step 3 Project add/edit/delete
  const handleAddProject = () => {
    if (!draftVault) return;
    const id = 'proj_' + Math.random().toString(36).slice(2, 9);
    const newProj = {
      id,
      title: 'New Project',
      description: 'Project description goes here...',
      outcomes: ['Accomplished outcome 1'],
      techStack: ['React'],
      year: new Date().getFullYear().toString(),
    };
    setDraftVault({
      ...draftVault,
      projects: [...draftVault.projects, newProj],
    });
    showToast('New project slot created below!', 'info');
  };

  const handleRemoveProject = (projId: string) => {
    if (!draftVault) return;
    setDraftVault({
      ...draftVault,
      projects: draftVault.projects.filter((p) => p.id !== projId),
    });
    showToast('Project removed.', 'info');
  };

  const handleProjectFieldChange = (projId: string, field: string, value: any) => {
    if (!draftVault) return;
    const updatedProjects = draftVault.projects.map((p) => {
      if (p.id === projId) {
        return { ...p, [field]: value };
      }
      return p;
    });
    setDraftVault({ ...draftVault, projects: updatedProjects });
  };

  // Activate Vault Confirmation CTA
  const handleActivateVault = () => {
    if (!draftVault) return;
    setVault(draftVault);
    showToast('Master Resume Vault Activated!', 'success');
    setActiveView('dashboard');
  };

  return (
    <div className="min-h-screen bg-[#0D0F17] flex flex-col items-center justify-start p-4 sm:p-8">
      
      {/* Step Header */}
      <div className="w-full max-w-4xl mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#6366F1]/20 rounded-xl border border-[#6366F1]/50 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#6366F1]" />
            </div>
            <span className="text-md font-extrabold text-[#F1F5F9] tracking-tight">ResumeEngine</span>
          </div>
          <div className="text-xs text-[#94A3B8] font-medium">Onboarding Portal</div>
        </div>

        {/* Wizard Steps indicator */}
        <div className="grid grid-cols-4 gap-2 mt-6">
          {[
            { s: 1, label: 'Import' },
            { s: 2, label: 'Validate' },
            { s: 3, label: 'Enrich' },
            { s: 4, label: 'Confirm' },
          ].map((item) => {
            const isActive = step === item.s;
            const isCompleted = step > item.s;
            return (
              <div key={item.s} className="flex flex-col gap-2">
                <div
                  className={`h-1.5 rounded-full transition-colors duration-300 ${
                    isCompleted
                      ? 'bg-[#10B981]'
                      : isActive
                      ? 'bg-[#6366F1]'
                      : 'bg-[#1C2030]'
                  }`}
                />
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider text-center ${
                    isActive ? 'text-[#6366F1]' : isCompleted ? 'text-[#10B981]' : 'text-[#94A3B8]/60'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Container Card */}
      <div className="w-full max-w-2xl bg-[#141720] border border-[#252A3D] rounded-2xl p-6 sm:p-8 shadow-xl relative min-h-[420px] flex flex-col justify-between">
        
        {/* Step 1: Upload Zone */}
        {step === 1 && (
          <div className="flex flex-col h-full justify-between flex-1">
            <div>
              <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Build Your Master Vault</h2>
              <p className="text-[#94A3B8] text-xs mt-1 mb-6">
                Your secure, AI-powered central resume database. Import your core background to begin.
              </p>

              {!isParsing && !parsingDone && (
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 transition-all ${
                    dragActive
                      ? 'border-[#6366F1] bg-[#6366F1]/5'
                      : 'border-[#252A3D] hover:border-[#6366F1]/50 bg-[#0D0F17]'
                  }`}
                >
                  <Upload className="w-10 h-10 text-[#94A3B8] group-hover:text-[#6366F1] mb-4" />
                  <p className="text-sm font-semibold text-[#F1F5F9] text-center">
                    Drag your CV here, or{' '}
                    <label className="text-[#6366F1] hover:text-[#818CF8] cursor-pointer underline transition-all">
                      browse
                      <input
                        type="file"
                        accept=".pdf,.docx,.txt"
                        className="hidden"
                        onChange={handleFileSelect}
                      />
                    </label>
                  </p>
                  <p className="text-xs text-[#94A3B8] mt-1">Supports PDF, DOCX, or text files</p>
                </div>
              )}

              {/* Parsing progress display */}
              {isParsing && (
                <div className="bg-[#0D0F17] border border-[#252A3D] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F1F5F9]">Parsing: {uploadedFileName}</span>
                    <span className="text-xs font-mono text-[#94A3B8]">{uploadedFileSize}</span>
                  </div>
                  
                  <div className="space-y-2">
                    {[
                      { s: 1, label: 'Reading document...', icon: FileText },
                      { s: 2, label: 'Extracting employment timelines...', icon: Layers },
                      { s: 3, label: 'Mapping skills clusters...', icon: Network },
                      { s: 4, label: 'Validating data completeness...', icon: CheckCircle },
                    ].map((pItem) => {
                      const done = parsingStep >= pItem.s;
                      const active = parsingStep === pItem.s - 1;
                      const Icon = pItem.icon;
                      return (
                        <div
                          key={pItem.s}
                          className={`flex items-center gap-3 p-3 rounded-lg text-xs font-medium border transition-colors ${
                            done
                              ? 'bg-[#10B981]/5 border-[#10B981]/20 text-[#10B981]'
                              : active
                              ? 'bg-[#6366F1]/5 border-[#6366F1]/20 text-[#6366F1]'
                              : 'bg-transparent border-transparent text-[#94A3B8]/40'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${active ? 'animate-spin' : ''}`} />
                          <span>{pItem.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Parsing Completed view */}
              {parsingDone && draftVault && (
                <div className="bg-[#10B981]/5 border border-[#10B981]/30 rounded-xl p-6 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 bg-[#10B981]/10 rounded-full flex items-center justify-center text-[#10B981] mb-3">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-[#F1F5F9]">AI Parsing Complete!</h3>
                  <p className="text-xs text-[#94A3B8] mt-1 max-w-sm">
                    We extracted {draftVault.experience.length} job roles, {draftVault.coreSkills.technical.length + draftVault.coreSkills.tools.length} core competencies, and {draftVault.projects.length} major projects from your file.
                  </p>
                  <div className="mt-4 px-3 py-1 bg-[#141720] border border-[#252A3D] rounded-full text-[10px] font-mono text-[#94A3B8]">
                    {uploadedFileName} ({uploadedFileSize})
                  </div>
                </div>
              )}
            </div>

            {/* Step 1 Actions */}
            {parsingDone && (
              <div className="mt-8 flex flex-col gap-4 border-t border-[#252A3D] pt-6">
                <Button variant="primary" className="w-full" onClick={() => setStep(2)}>
                  Next: Validate Completeness <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Step 2: Validation */}
        {step === 2 && draftVault && (
          <div className="flex flex-col h-full justify-between flex-1">
            <div>
              <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Completeness & Metric Interview</h2>
              <p className="text-[#94A3B8] text-xs mt-1 mb-6">
                Strengthen achievements with specific metrics. Double-check your portfolio dashboard gauges.
              </p>

              {/* Double Score Gauges */}
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-center mb-6">
                <ScoreGauge value={scores.atsScore} label="ATS Readiness" />
                <ScoreGauge value={scores.impactScore} label="Impact Depth" />
              </div>

              {/* Metric Interview Area */}
              <div className="space-y-4 max-h-[320px] overflow-y-auto pr-2">
                {flaggedBulletIds.length > 0 ? (
                  <div>
                    <span className="text-[10px] font-bold text-[#F59E0B] uppercase tracking-wider mb-2 block">
                      Achievements Lacking Metric Context ({flaggedBulletIds.length})
                    </span>

                    {/* Bulk actions panel with premium design and typography */}
                    <div className="mb-5 bg-[#171a29] border border-[#2c3249] rounded-2xl p-4 shadow-xl shadow-black/30 relative overflow-hidden">
                      {/* Ambient background glow */}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                      
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-5 h-5 rounded-full bg-[#6366F1]/10 flex items-center justify-center text-[#6366F1]">
                          <Sparkles className="w-3 h-3 text-[#818CF8]" />
                        </div>
                        <h4 className="text-[11px] font-bold text-[#F1F5F9] uppercase tracking-wider">
                          Dynamic Speed Pipeline
                        </h4>
                        <span className="ml-auto px-2 py-0.5 bg-indigo-500/10 text-[#818CF8] text-[9px] font-semibold rounded-full border border-indigo-500/20">
                          {flaggedBulletIds.length} bullets
                        </span>
                      </div>
                      
                      <p className="text-[11px] text-[#94A3B8] leading-relaxed mb-4">
                        Tackle all metric enhancements simultaneously. Choose to automatically generate realistic XYZ performance parameters, or keep descriptions as originally written.
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="flex-1 text-[11px] font-bold flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#6366F1]/10 to-[#818CF8]/10 hover:from-[#6366F1]/20 hover:to-[#818CF8]/20 border border-[#6366F1]/40 hover:border-[#818CF8] text-[#E0E7FF] transition-all shadow-sm"
                          onClick={handleAutoRefineAll}
                          isLoading={isBulkRefining}
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#818CF8]" />
                          Auto-Refine All ({flaggedBulletIds.length})
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="flex-1 text-[11px] font-bold flex items-center justify-center gap-1.5 border border-[#252A3D] hover:border-[#94A3B8]/30 hover:bg-[#141720]/40 text-[#94A3B8]"
                          onClick={handleSkipAllValidations}
                          disabled={isBulkRefining}
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-[#94A3B8]" />
                          Skip All Validations
                        </Button>
                      </div>
                    </div>

                    {/* Find the first flagged bullet to interview */}
                    {(() => {
                      const nextBulletId = flaggedBulletIds[0];
                      let foundBullet: VaultBullet | null = null;
                      let foundRoleName = '';
                      
                      for (const exp of draftVault.experience) {
                        const b = exp.bullets.find((bu) => bu.id === nextBulletId);
                        if (b) {
                          foundBullet = b;
                          foundRoleName = `${exp.role} at ${exp.company}`;
                          break;
                        }
                      }

                      if (!foundBullet) return null;

                      const original = foundBullet.raw;
                      const refined = refinedBullets[nextBulletId];
                      const isLoading = loadingRefine[nextBulletId];

                      return (
                        <div className="border border-[#F59E0B]/20 bg-[#1C2030]/40 rounded-xl p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono text-[#F59E0B]">
                              Role: {foundRoleName}
                            </span>
                            <span className="px-2 py-0.5 bg-[#F59E0B]/10 rounded text-[9px] text-[#F59E0B] font-bold">
                              Low Impact
                            </span>
                          </div>
                          
                          <blockquote className="border-l-2 border-[#F59E0B] pl-3 italic text-xs text-[#F1F5F9]">
                            "{original}"
                          </blockquote>

                          {!refined && (
                            <div className="space-y-2">
                              <p className="text-[11px] text-[#94A3B8]">
                                What was the quantifiable outcome? (e.g. reduced build time by 20%, saved 15 hours a week)
                              </p>
                              <textarea
                                value={interviewInputs[nextBulletId] || ''}
                                onChange={(e) =>
                                  setInterviewInputs({
                                    ...interviewInputs,
                                    [nextBulletId]: e.target.value,
                                  })
                                }
                                placeholder="e.g. saved 2 weeks per quarter, reduced errors by 40%"
                                className="w-full bg-[#0D0F17] border border-[#252A3D] text-[#F1F5F9] text-xs p-2.5 rounded-lg focus:outline-none focus:border-[#6366F1]"
                                rows={2}
                              />
                              <Button
                                size="sm"
                                variant="primary"
                                className="w-full"
                                isLoading={isLoading}
                                onClick={() => handleRefineBullet(nextBulletId, original)}
                              >
                                Reformat with AI
                              </Button>
                            </div>
                          )}

                          {refined && (
                            <div className="space-y-2 animate-in fade-in duration-200">
                              <span className="text-[10px] font-bold text-[#10B981] uppercase block">
                                AI Refined Dynamic Bullet:
                              </span>
                              <div className="bg-[#10B981]/5 border border-[#10B981]/20 rounded-lg p-3 text-xs text-[#F1F5F9]">
                                "{refined}"
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="primary"
                                  className="flex-1"
                                  onClick={() => handleAcceptRefined(nextBulletId)}
                                >
                                  Accept and Inject
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setRefinedBullets((prev) => {
                                      const c = { ...prev };
                                      delete c[nextBulletId];
                                      return c;
                                    });
                                  }}
                                >
                                  Retry
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="bg-[#10B981]/5 border border-[#10B981]/20 rounded-xl p-6 text-center">
                    <CheckCircle className="w-8 h-8 text-[#10B981] mx-auto mb-2" />
                    <h3 className="text-sm font-bold text-[#F1F5F9]">Metrics Fully Strengthened!</h3>
                    <p className="text-xs text-[#94A3B8] mt-1">
                      Outstanding work. Your impact score has hit maximum potential depth. Proceed to profile enrichment.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Step 2 Actions */}
            <div className="mt-8 flex gap-3 border-t border-[#252A3D] pt-6">
              <Button variant="ghost" className="flex-1" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => setStep(3)}
                disabled={flaggedBulletIds.length > 0}
              >
                Next: Enrich Profile <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Profile Enrichment Accordions */}
        {step === 3 && draftVault && (
          <div className="flex flex-col h-full justify-between flex-1">
            <div>
              <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Profile Enrichment</h2>
              <p className="text-[#94A3B8] text-xs mt-1 mb-6">
                Fine-tune meta options, skill clusters, and project outcomes.
              </p>

              <div className="space-y-4 max-h-[340px] overflow-y-auto pr-2 text-xs">
                
                {/* Accordion Section A: Career Meta */}
                <div className="border border-[#252A3D] rounded-xl overflow-hidden bg-[#0D0F17]/50">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion({ ...openAccordion, career: !openAccordion.career })}
                    className="w-full flex items-center justify-between p-4 font-bold text-[#F1F5F9] hover:bg-[#1C2030]/20 text-left"
                  >
                    <span className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[#6366F1]" />
                      A — Career Meta Profile
                    </span>
                    {openAccordion.career ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {openAccordion.career && (
                    <div className="p-4 border-t border-[#252A3D] space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Target Roles</label>
                        <TagInput
                          tags={draftVault.metaProfile.targetRoles || []}
                          onChange={(tags) => handleMetaFieldChange('targetRoles', tags)}
                          placeholder="e.g. Senior Platform Engineer (Enter to add)"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Target Industries</label>
                        <TagInput
                          tags={draftVault.metaProfile.targetIndustries || []}
                          onChange={(tags) => handleMetaFieldChange('targetIndustries', tags)}
                          placeholder="e.g. Fintech, SaaS"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Work Preference</label>
                          <select
                            value={draftVault.metaProfile.workPreference || ''}
                            onChange={(e) => handleMetaFieldChange('workPreference', e.target.value)}
                            className="w-full bg-[#0D0F17] border border-[#252A3D] text-[#F1F5F9] p-2 rounded-lg"
                          >
                            <option value="Remote">Remote</option>
                            <option value="Hybrid">Hybrid</option>
                            <option value="On-Site">On-Site</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Notice Period</label>
                          <input
                            type="text"
                            value={draftVault.metaProfile.noticePeriod || ''}
                            onChange={(e) => handleMetaFieldChange('noticePeriod', e.target.value)}
                            className="w-full bg-[#0D0F17] border border-[#252A3D] text-[#F1F5F9] p-2 rounded-lg"
                            placeholder="e.g. 1 month"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Accordion Section B: Deep Skills & Certifications */}
                <div className="border border-[#252A3D] rounded-xl overflow-hidden bg-[#0D0F17]/50">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion({ ...openAccordion, skills: !openAccordion.skills })}
                    className="w-full flex items-center justify-between p-4 font-bold text-[#F1F5F9] hover:bg-[#1C2030]/20 text-left"
                  >
                    <span className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#10B981]" />
                      B — Skills Clusters & Credentials
                    </span>
                    {openAccordion.skills ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {openAccordion.skills && (
                    <div className="p-4 border-t border-[#252A3D] space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Technical Skills</label>
                        <TagInput
                          tags={draftVault.coreSkills.technical || []}
                          onChange={(tags) => handleSkillsChange('technical', tags)}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Tools & Platforms</label>
                        <TagInput
                          tags={draftVault.coreSkills.tools || []}
                          onChange={(tags) => handleSkillsChange('tools', tags)}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Methodologies</label>
                        <TagInput
                          tags={draftVault.coreSkills.methodologies || []}
                          onChange={(tags) => handleSkillsChange('methodologies', tags)}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">Soft Skills</label>
                        <TagInput
                          tags={draftVault.coreSkills.softSkills || []}
                          onChange={(tags) => handleSkillsChange('softSkills', tags)}
                        />
                      </div>

                      {/* Certifications Table */}
                      <div className="pt-2">
                        <div className="flex justify-between items-center mb-1.5">
                          <label className="text-[10px] font-bold text-[#94A3B8] uppercase">Certifications</label>
                          <button
                            type="button"
                            onClick={handleAddCertRow}
                            className="text-[10px] text-[#10B981] font-semibold hover:underline flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" /> Add Row
                          </button>
                        </div>
                        
                        <div className="border border-[#252A3D] rounded-lg overflow-hidden">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-[#1C2030] text-[10px] text-[#94A3B8] uppercase">
                                <th className="p-2 border-b border-[#252A3D]">Name</th>
                                <th className="p-2 border-b border-[#252A3D]">Issuer</th>
                                <th className="p-2 border-b border-[#252A3D] w-20">Year</th>
                                <th className="p-2 border-b border-[#252A3D] w-10"></th>
                              </tr>
                            </thead>
                            <tbody>
                              {(draftVault.coreSkills.certifications || []).map((cert, index) => (
                                <tr key={index} className="border-b border-[#252A3D]">
                                  <td className="p-1">
                                    <input
                                      type="text"
                                      value={cert.name}
                                      onChange={(e) => handleCertFieldChange(index, 'name', e.target.value)}
                                      className="w-full bg-transparent p-1.5 text-xs text-[#F1F5F9] focus:outline-none"
                                      placeholder="e.g. AWS Solutions Architect"
                                    />
                                  </td>
                                  <td className="p-1">
                                    <input
                                      type="text"
                                      value={cert.issuer}
                                      onChange={(e) => handleCertFieldChange(index, 'issuer', e.target.value)}
                                      className="w-full bg-transparent p-1.5 text-xs text-[#F1F5F9] focus:outline-none"
                                      placeholder="e.g. AWS"
                                    />
                                  </td>
                                  <td className="p-1">
                                    <input
                                      type="text"
                                      value={cert.year}
                                      onChange={(e) => handleCertFieldChange(index, 'year', e.target.value)}
                                      className="w-full bg-transparent p-1.5 text-xs text-[#F1F5F9] focus:outline-none text-center"
                                      placeholder="2024"
                                    />
                                  </td>
                                  <td className="p-1 text-center">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCertRow(index)}
                                      className="text-[#EF4444] hover:text-red-400 p-1"
                                    >
                                      <Trash className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                              {(draftVault.coreSkills.certifications || []).length === 0 && (
                                <tr>
                                  <td colSpan={4} className="p-4 text-center text-xs text-[#94A3B8]/50 italic">
                                    No certifications added yet.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Accordion Section C: Projects Review */}
                <div className="border border-[#252A3D] rounded-xl overflow-hidden bg-[#0D0F17]/50">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion({ ...openAccordion, projects: !openAccordion.projects })}
                    className="w-full flex items-center justify-between p-4 font-bold text-[#F1F5F9] hover:bg-[#1C2030]/20 text-left"
                  >
                    <span className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-[#F59E0B]" />
                      C — Projects Review
                    </span>
                    {openAccordion.projects ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {openAccordion.projects && (
                    <div className="p-4 border-t border-[#252A3D] space-y-4">
                      {draftVault.projects.map((proj) => (
                        <div key={proj.id} className="border border-[#252A3D] rounded-xl p-3 bg-[#0D0F17]/30 space-y-2 relative">
                          <button
                            type="button"
                            onClick={() => handleRemoveProject(proj.id)}
                            className="absolute top-3 right-3 text-[#94A3B8] hover:text-[#EF4444] transition-colors"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                          
                          <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-2">
                              <label className="block text-[9px] font-bold text-[#94A3B8] uppercase">Title</label>
                              <input
                                type="text"
                                value={proj.title}
                                onChange={(e) => handleProjectFieldChange(proj.id, 'title', e.target.value)}
                                className="w-full bg-transparent border-b border-[#252A3D] text-xs font-semibold text-[#F1F5F9] pb-1 focus:outline-none focus:border-[#6366F1]"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-[#94A3B8] uppercase">Year</label>
                              <input
                                type="text"
                                value={proj.year}
                                onChange={(e) => handleProjectFieldChange(proj.id, 'year', e.target.value)}
                                className="w-full bg-transparent border-b border-[#252A3D] text-xs font-semibold text-[#F1F5F9] pb-1 text-center focus:outline-none focus:border-[#6366F1]"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[9px] font-bold text-[#94A3B8] uppercase mb-1">Description</label>
                            <textarea
                              value={proj.description}
                              onChange={(e) => handleProjectFieldChange(proj.id, 'description', e.target.value)}
                              rows={2}
                              className="w-full bg-[#141720] border border-[#252A3D] rounded p-2 text-xs text-[#94A3B8]"
                            />
                          </div>

                          <div>
                            <label className="block text-[9px] font-bold text-[#94A3B8] uppercase mb-1">Outcomes</label>
                            <TagInput
                              tags={proj.outcomes || []}
                              onChange={(tags) => handleProjectFieldChange(proj.id, 'outcomes', tags)}
                              placeholder="Add specific outcome"
                            />
                          </div>

                          <div>
                            <label className="block text-[9px] font-bold text-[#94A3B8] uppercase mb-1">Tech Stack</label>
                            <TagInput
                              tags={proj.techStack || []}
                              onChange={(tags) => handleProjectFieldChange(proj.id, 'techStack', tags)}
                            />
                          </div>
                        </div>
                      ))}

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="w-full"
                        onClick={handleAddProject}
                      >
                        <Plus className="w-4 h-4 mr-1.5" /> Add Project Component
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Step 3 Actions */}
            <div className="mt-8 flex gap-3 border-t border-[#252A3D] pt-6">
              <Button variant="ghost" className="flex-1" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button variant="primary" className="flex-1" onClick={() => setStep(4)}>
                Next: Review and Confirm <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Vault Review Summary */}
        {step === 4 && draftVault && (
          <div className="flex flex-col h-full justify-between flex-1">
            <div>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Confirm Master Vault</h2>
                  <p className="text-[#94A3B8] text-xs mt-1">
                    Your full portfolio database representation. Verify information layout prior to activation.
                  </p>
                </div>
                {/* Repetitive Gauges in small */}
                <div className="flex gap-2">
                  <div className="px-2.5 py-1.5 bg-[#1C2030] rounded-lg border border-[#252A3D] text-center">
                    <div className="text-[10px] text-[#94A3B8] font-bold">ATS</div>
                    <div className="text-xs font-bold text-[#10B981]">{scores.atsScore}%</div>
                  </div>
                  <div className="px-2.5 py-1.5 bg-[#1C2030] rounded-lg border border-[#252A3D] text-center">
                    <div className="text-[10px] text-[#94A3B8] font-bold">DEPTH</div>
                    <div className="text-xs font-bold text-[#10B981]">{scores.impactScore}%</div>
                  </div>
                </div>
              </div>

              {/* Master Portfolio Review Ledger */}
              <div className="space-y-4 max-h-[340px] overflow-y-auto pr-2 text-xs border border-[#252A3D]/60 rounded-xl p-4 bg-[#0D0F17]/50">
                
                {/* Personal */}
                <div className="relative group border-b border-[#252A3D] pb-3">
                  <button
                    onClick={() => setStep(3)}
                    className="absolute top-0 right-0 p-1 text-[#94A3B8] hover:text-[#6366F1]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <h3 className="text-sm font-extrabold text-[#F1F5F9]">{draftVault.personal.fullName}</h3>
                  <p className="text-[#818CF8] font-medium text-[11px] mt-0.5">{draftVault.personal.headline}</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-[#94A3B8] mt-2">
                    <div>Email: {draftVault.personal.email}</div>
                    <div>Phone: {draftVault.personal.phone}</div>
                    <div>Loc: {draftVault.personal.location}</div>
                    <div>LinkedIn: {draftVault.personal.linkedIn}</div>
                  </div>
                </div>

                {/* Executive Summary */}
                <div className="border-b border-[#252A3D] pb-3">
                  <span className="text-[9px] font-bold text-[#6366F1] uppercase tracking-wider block mb-1">
                    Executive Profile Summary
                  </span>
                  <p className="text-[#94A3B8] leading-relaxed italic">{draftVault.executiveSummary}</p>
                </div>

                {/* Experience Ledger */}
                <div className="border-b border-[#252A3D] pb-3 space-y-2.5">
                  <span className="text-[9px] font-bold text-[#10B981] uppercase tracking-wider block">
                    Experience Timeline ({draftVault.experience.length} roles)
                  </span>
                  {draftVault.experience.map((exp) => (
                    <div key={exp.id} className="space-y-1 pl-2 border-l border-[#252A3D]">
                      <div className="flex justify-between font-bold text-[#F1F5F9]">
                        <span>{exp.role}</span>
                        <span className="text-[10px] text-[#94A3B8]">{exp.startDate} - {exp.endDate}</span>
                      </div>
                      <div className="text-[10px] text-[#818CF8] font-semibold">{exp.company} · {exp.industry}</div>
                      <ul className="list-disc pl-4 space-y-1 mt-1 text-[#94A3B8] leading-relaxed">
                        {exp.bullets.map((b) => (
                          <li key={b.id} className="text-[11px]">
                            {b.xyzFormatted || b.raw}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Skills Summary */}
                <div className="border-b border-[#252A3D] pb-3 space-y-2">
                  <span className="text-[9px] font-bold text-[#F59E0B] uppercase tracking-wider block">
                    Competencies & Accreditations
                  </span>
                  <div className="grid grid-cols-2 gap-3 pl-1">
                    <div>
                      <span className="text-[9px] text-[#94A3B8] font-bold block mb-1">Technical Stack</span>
                      <div className="flex flex-wrap gap-1">
                        {draftVault.coreSkills.technical.map((t) => (
                          <span key={t} className="px-1.5 py-0.5 bg-[#1C2030] text-white text-[9px] rounded font-mono">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-[9px] text-[#94A3B8] font-bold block mb-1">Tools & Automation</span>
                      <div className="flex flex-wrap gap-1">
                        {draftVault.coreSkills.tools.map((t) => (
                          <span key={t} className="px-1.5 py-0.5 bg-[#1C2030] text-white text-[9px] rounded font-mono">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Projects */}
                {draftVault.projects.length > 0 && (
                  <div className="pb-1 space-y-2">
                    <span className="text-[9px] font-bold text-[#F59E0B] uppercase tracking-wider block">
                      Featured Portfolios & Projects
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {draftVault.projects.map((p) => (
                        <div key={p.id} className="bg-[#1C2030]/30 border border-[#252A3D] rounded-lg p-2.5 space-y-1">
                          <div className="font-bold text-white text-[11px]">{p.title} ({p.year})</div>
                          <p className="text-[#94A3B8] text-[10px] leading-relaxed">{p.description}</p>
                          <div className="flex flex-wrap gap-1 pt-1">
                            {p.techStack.map((tech) => (
                              <span key={tech} className="px-1 py-0.5 bg-[#252A3D] text-[9px] text-white rounded">
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Step 4 Actions */}
            <div className="mt-8 flex gap-3 border-t border-[#252A3D] pt-6">
              <Button variant="ghost" className="flex-1" onClick={() => setStep(3)}>
                Back
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleActivateVault}>
                Activate Vault <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
