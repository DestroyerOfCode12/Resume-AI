import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { generateCoverLetter, generateCheatSheet } from '../lib/geminiApi';
import { ResumePreview } from '../components/builder/ResumePreview';
import { Button } from '../components/ui/Button';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import {
  FileDown,
  FileText,
  Mail,
  HelpCircle,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Target,
  Briefcase,
  Users,
  ArrowRight,
} from 'lucide-react';

export const Outputs: React.FC = () => {
  const {
    vault,
    tailoredResume,
    jobAnalysis,
    coverLetter,
    setCoverLetter,
    cheatSheet,
    setCheatSheet,
    setActiveView,
  } = useAppStore();

  const { showToast } = useToastStore();
  const [activeTab, setActiveTab] = useState<'resume' | 'cover' | 'cheat'>('resume');

  // Loading states
  const [loadingCover, setLoadingCover] = useState(false);
  const [loadingCheat, setLoadingCheat] = useState(false);

  // Copied indicator states
  const [copiedLetter, setCopiedLetter] = useState(false);

  // Interactive cheat sheet accordions
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);
  const [expandedStory, setExpandedStory] = useState<number | null>(null);

  // Auto-generate Cover Letter if null
  useEffect(() => {
    if (activeTab === 'cover' && !coverLetter && tailoredResume && jobAnalysis && vault) {
      generateCoverLetterHandler();
    }
  }, [activeTab, coverLetter, tailoredResume, jobAnalysis, vault]);

  // Auto-generate Cheat Sheet if null
  useEffect(() => {
    if (activeTab === 'cheat' && !cheatSheet && tailoredResume && jobAnalysis) {
      generateCheatSheetHandler();
    }
  }, [activeTab, cheatSheet, tailoredResume, jobAnalysis]);

  const generateCoverLetterHandler = async () => {
    if (!tailoredResume || !jobAnalysis || !vault) return;
    setLoadingCover(true);
    try {
      const letter = await generateCoverLetter(tailoredResume, jobAnalysis, vault.personal);
      setCoverLetter(letter);
      showToast('Custom cover letter ghostwritten successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Cover letter generation failed — try again.', 'error');
    } finally {
      setLoadingCover(false);
    }
  };

  const generateCheatSheetHandler = async () => {
    if (!tailoredResume || !jobAnalysis) return;
    setLoadingCheat(true);
    try {
      const sheet = await generateCheatSheet(tailoredResume, jobAnalysis);
      setCheatSheet(sheet);
      showToast('Interview brief compiled securely!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Cheat brief generation failed — try again.', 'error');
    } finally {
      setLoadingCheat(false);
    }
  };

  const oklabToRgb = (L: number, a: number, b: number, alpha = 1) => {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const b_rgb = -0.0041960863 * l - 0.7034186145 * m + 1.7076146190 * s;

    const linearToSRGB = (c: number) => {
      if (isNaN(c)) return 0;
      return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    };

    const r_srgb = linearToSRGB(r);
    const g_srgb = linearToSRGB(g);
    const b_srgb = linearToSRGB(b_rgb);

    const r8 = Math.max(0, Math.min(255, Math.round(r_srgb * 255)));
    const g8 = Math.max(0, Math.min(255, Math.round(g_srgb * 255)));
    const b8 = Math.max(0, Math.min(255, Math.round(b_srgb * 255)));

    return `rgba(${r8}, ${g8}, ${b8}, ${alpha})`;
  };

  const cleanOklchAndOklabStyles = (cssText: string): string => {
    // Replace oklch(...)
    let cleaned = cssText.replace(/oklch\(([^)]+)\)/g, (match, p1) => {
      try {
        const parts = p1.trim().split(/[\s,]+/);
        if (parts.length < 3) return match;
        
        let lStr = parts[0];
        let cStr = parts[1];
        let hStr = parts[2];
        let aStr = parts[4] || parts[3] || '1';
        
        if (parts[3] === '/') {
          aStr = parts[4] || '1';
        } else if (parts[3] && !aStr) {
          aStr = parts[3];
        }

        let L = lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
        let C = parseFloat(cStr);
        let H = parseFloat(hStr);
        let A = aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr);

        if (isNaN(L) || isNaN(C) || isNaN(H)) return match;
        if (isNaN(A)) A = 1;

        const hRad = (H * Math.PI) / 180;
        const aVal = C * Math.cos(hRad);
        const bVal = C * Math.sin(hRad);

        return oklabToRgb(L, aVal, bVal, A);
      } catch (e) {
        console.error('Error parsing oklch color', match, e);
        return 'rgba(0,0,0,0)';
      }
    });

    // Replace oklab(...)
    cleaned = cleaned.replace(/oklab\(([^)]+)\)/g, (match, p1) => {
      try {
        const parts = p1.trim().split(/[\s,]+/);
        if (parts.length < 3) return match;

        let lStr = parts[0];
        let aStrVal = parts[1];
        let bStrVal = parts[2];
        let aStr = parts[4] || parts[3] || '1';
        
        if (parts[3] === '/') {
          aStr = parts[4] || '1';
        } else if (parts[3] && !aStr) {
          aStr = parts[3];
        }

        let L = lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
        let aVal = parseFloat(aStrVal);
        let bVal = parseFloat(bStrVal);
        let A = aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr);

        if (isNaN(L) || isNaN(aVal) || isNaN(bVal)) return match;
        if (isNaN(A)) A = 1;

        return oklabToRgb(L, aVal, bVal, A);
      } catch (e) {
        console.error('Error parsing oklab color', match, e);
        return 'rgba(0,0,0,0)';
      }
    });

    return cleaned;
  };

  // Export PDF (html2canvas -> jspdf)
  const exportPDF = async () => {
    const element = document.getElementById('resume-preview-card');
    if (!element) {
      showToast('Resume element preview not found', 'error');
      return;
    }
    showToast('Compiling PDF structure with metric overrides...', 'info');

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        onclone: (clonedDoc) => {
          // Clean all <style> tag contents
          const styleTags = clonedDoc.getElementsByTagName('style');
          for (let i = 0; i < styleTags.length; i++) {
            const tag = styleTags[i];
            if (tag.textContent) {
              tag.textContent = cleanOklchAndOklabStyles(tag.textContent);
            }
          }

          // Clean elements with oklch/oklab inline styles
          const allElements = clonedDoc.getElementsByTagName('*');
          for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i] as HTMLElement;
            if (el && el.style) {
              const cssText = el.style.cssText;
              if (cssText && (cssText.includes('oklch') || cssText.includes('oklab'))) {
                el.style.cssText = cleanOklchAndOklabStyles(cssText);
              }
            }
          }
        },
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${(vault?.personal.fullName || 'Candidate').replace(/\s+/g, '_')}_Resume.pdf`);
      showToast('PDF Resume downloaded successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('PDF compile failed — please retry.', 'error');
    }
  };

  // Export DOCX (docx package)
  const exportDOCX = async () => {
    if (!tailoredResume || !vault) return;
    showToast('Compiling high-compliance DOCX asset...', 'info');

    try {
      const sections = [];

      // Name
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: vault.personal.fullName, bold: true, size: 36 })],
          spacing: { after: 120 },
        })
      );

      // Headline
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: vault.personal.headline, size: 20, color: '555555', italics: true })],
          spacing: { after: 180 },
        })
      );

      // Contact row
      sections.push(
        new Paragraph({
          children: [
            new TextRun({
              text: [vault.personal.email, vault.personal.phone, vault.personal.location, vault.personal.linkedIn]
                .filter(Boolean)
                .join('  ·  '),
              size: 18,
            }),
          ],
          spacing: { after: 240 },
        })
      );

      // Summary
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: 'PROFESSIONAL SUMMARY', bold: true, size: 20, allCaps: true })],
          spacing: { before: 200, after: 100 },
        })
      );
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: tailoredResume.tailored_summary, size: 20 })],
          spacing: { after: 240 },
        })
      );

      // Experience
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: 'EXPERIENCE', bold: true, size: 20, allCaps: true })],
          spacing: { before: 200, after: 120 },
        })
      );

      for (const exp of tailoredResume.selected_experience) {
        sections.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${exp.role}  |  ${exp.company}`, bold: true, size: 20 }),
              new TextRun({ text: `    (${exp.startDate} – ${exp.endDate})`, size: 18, color: '555555' }),
            ],
            spacing: { before: 120, after: 80 },
          })
        );
        for (const bullet of exp.bullets) {
          sections.push(
            new Paragraph({
              children: [new TextRun({ text: `• ${bullet}`, size: 20 })],
              spacing: { after: 60 },
            })
          );
        }
      }

      // Projects
      if (tailoredResume.selected_projects && tailoredResume.selected_projects.length > 0) {
        sections.push(
          new Paragraph({
            children: [new TextRun({ text: 'KEY PROJECTS', bold: true, size: 20, allCaps: true })],
            spacing: { before: 200, after: 120 },
          })
        );
        for (const proj of tailoredResume.selected_projects) {
          sections.push(
            new Paragraph({
              children: [new TextRun({ text: proj.title, bold: true, size: 20 })],
              spacing: { before: 100, after: 60 },
            })
          );
          sections.push(
            new Paragraph({
              children: [new TextRun({ text: proj.description, size: 20 })],
              spacing: { after: 80 },
            })
          );
          if (proj.outcomes) {
            for (const outcome of proj.outcomes) {
              sections.push(
                new Paragraph({
                  children: [new TextRun({ text: `• ${outcome}`, size: 20 })],
                  spacing: { after: 60 },
                })
              );
            }
          }
        }
      }

      // Skills
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: 'CORE SKILLS', bold: true, size: 20, allCaps: true })],
          spacing: { before: 200, after: 120 },
        })
      );
      sections.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Technical competencies: ', bold: true, size: 20 }),
            new TextRun({ text: tailoredResume.selected_skills.technical.join(', '), size: 20 }),
          ],
          spacing: { after: 60 },
        })
      );
      sections.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Tools & Platforms: ', bold: true, size: 20 }),
            new TextRun({ text: tailoredResume.selected_skills.tools.join(', '), size: 20 }),
          ],
          spacing: { after: 60 },
        })
      );
      sections.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Methodologies: ', bold: true, size: 20 }),
            new TextRun({ text: tailoredResume.selected_skills.methodologies.join(', '), size: 20 }),
          ],
          spacing: { after: 120 },
        })
      );

      const doc = new Document({
        sections: [{ properties: {}, children: sections }],
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${(vault?.personal.fullName || 'Candidate').replace(/\s+/g, '_')}_Resume.docx`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('High-compliance DOCX downloaded successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('DOCX compile failed — please retry.', 'error');
    }
  };

  // Export Cover Letter as DOCX
  const exportCoverLetterDOCX = async () => {
    if (!coverLetter || !vault) return;
    showToast('Compiling Cover Letter DOCX...', 'info');

    try {
      const paragraphs = coverLetter.split('\n\n').map((pText) => {
        return new Paragraph({
          children: [new TextRun({ text: pText, size: 24 })],
          spacing: { after: 200 },
        });
      });

      const doc = new Document({
        sections: [{ properties: {}, children: paragraphs }],
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${vault.personal.fullName.replace(/\s+/g, '_')}_Cover_Letter.docx`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('Cover Letter DOCX compiled!', 'success');
    } catch (err) {
      console.error(err);
      showToast('DOCX compile failed.', 'error');
    }
  };

  // Copy cover letter to clipboard
  const handleCopyLetter = () => {
    if (!coverLetter) return;
    navigator.clipboard.writeText(coverLetter);
    setCopiedLetter(true);
    showToast('Cover letter copied to clipboard!', 'success');
    setTimeout(() => setCopiedLetter(false), 2000);
  };

  // Empty state if tailoredResume is null
  if (!tailoredResume) {
    return (
      <div className="flex-1 overflow-y-auto p-8 bg-[#0D0F17] flex items-center justify-center">
        <div className="max-w-md text-center p-8 border border-[#252A3D] bg-[#141720]/40 rounded-2xl space-y-6">
          <div className="w-14 h-14 bg-[#1C2030] border border-[#252A3D] rounded-full flex items-center justify-center text-[#6366F1] shadow-lg mx-auto">
            <FileDown className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Tailored Outputs Empty</h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              You haven't compiled a tailored CV yet. Launch our pipeline in the Resume Builder workspace to target a custom role.
            </p>
          </div>
          <Button variant="primary" size="sm" className="w-full flex items-center justify-center gap-2" onClick={() => setActiveView('builder')}>
            <span>Open Resume Builder</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-[#090A0F]">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* View Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-[#252A3D]">
          <div>
            <h1 className="text-2xl font-bold text-[#F1F5F9] tracking-tight flex items-center gap-2">
              <FileDown className="w-6 h-6 text-[#6366F1]" />
              Tailored Output Suite
            </h1>
            <p className="text-[#94A3B8] text-xs mt-1">
              Review, edit, and export your dynamically aligned assets. All files are fully optimized.
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1C2030] rounded-xl border border-[#252A3D] text-[#10B981] text-xs font-semibold">
            <Sparkles className="w-4 h-4 text-[#10B981]" />
            Asset Suite Ready
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-[#252A3D] bg-[#141720]/20 p-1 rounded-xl text-xs">
          <button
            onClick={() => setActiveTab('resume')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold transition-all ${
              activeTab === 'resume'
                ? 'bg-[#6366F1] text-white shadow'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <FileText className="w-4 h-4" />
            Tailored Resume
          </button>
          <button
            onClick={() => setActiveTab('cover')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold transition-all relative ${
              activeTab === 'cover'
                ? 'bg-[#6366F1] text-white shadow'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Mail className="w-4 h-4" />
            Cover Letter
            {!coverLetter && (
              <span className="absolute top-2.5 right-4 w-2 h-2 bg-[#6366F1] rounded-full animate-ping" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('cheat')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold transition-all relative ${
              activeTab === 'cheat'
                ? 'bg-[#6366F1] text-white shadow'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            Interview Brief
            {!cheatSheet && (
              <span className="absolute top-2.5 right-4 w-2 h-2 bg-[#6366F1] rounded-full animate-ping" />
            )}
          </button>
        </div>

        {/* Content Deck Panels */}
        <div className="min-h-[500px]">
          
          {/* TAB 1: TAILORED RESUME PREVIEW & DOWNLOADS */}
          {activeTab === 'resume' && (
            <div className="flex flex-col items-center gap-8 animate-in fade-in duration-300">
              <ResumePreview />

              {/* Action Bar */}
              <div className="flex gap-4 w-full max-w-[595px]">
                <Button variant="secondary" className="flex-1 py-3 text-xs" onClick={exportDOCX}>
                  Export Word (DOCX)
                </Button>
                <Button variant="primary" className="flex-1 py-3 text-xs" onClick={exportPDF}>
                  Download PDF (A4)
                </Button>
              </div>
            </div>
          )}

          {/* TAB 2: COVER LETTER VIEW */}
          {activeTab === 'cover' && (
            <div className="flex flex-col items-center gap-6 animate-in fade-in duration-300">
              
              {loadingCover ? (
                /* Pulsing Skeleton Loader */
                <div className="w-full max-w-[595px] h-[650px] bg-white rounded-xl shadow-2xl p-12 space-y-6">
                  <div className="h-6 bg-slate-200 rounded w-1/4 animate-pulse" />
                  <div className="space-y-3 pt-6">
                    <div className="h-4 bg-slate-100 rounded w-full animate-pulse" />
                    <div className="h-4 bg-slate-100 rounded w-full animate-pulse" />
                    <div className="h-4 bg-slate-100 rounded w-5/6 animate-pulse" />
                  </div>
                  <div className="space-y-3 pt-6">
                    <div className="h-4 bg-slate-100 rounded w-full animate-pulse" />
                    <div className="h-4 bg-slate-100 rounded w-11/12 animate-pulse" />
                    <div className="h-4 bg-slate-100 rounded w-full animate-pulse" />
                  </div>
                  <div className="space-y-3 pt-6">
                    <div className="h-4 bg-slate-100 rounded w-3/4 animate-pulse" />
                    <div className="h-4 bg-slate-100 rounded w-1/2 animate-pulse" />
                  </div>
                </div>
              ) : (
                /* Cover Letter paper container wrapped in horizontal scroll for mobile viewports */
                <div className="w-full overflow-x-auto pb-4 flex justify-start sm:justify-center">
                  <div className="w-full max-w-[595px] min-h-[650px] bg-white text-[#1A1A1A] px-12 py-10 shadow-2xl border border-slate-200 flex flex-col justify-between overflow-visible text-left relative shrink-0">
                    <div>
                      {/* Tiny Edit Help Flag */}
                      <div className="absolute top-3 right-4 px-2 py-0.5 bg-slate-100 rounded text-[9px] font-sans text-slate-500 font-bold pointer-events-none select-none">
                        ✎ Click to edit in-place
                      </div>

                      <div className="border-b border-slate-100 pb-4 mb-6">
                        <h2 className="text-md font-bold tracking-tight text-slate-900">
                          {vault?.personal.fullName}
                        </h2>
                        <p className="text-[10px] text-slate-500 font-serif italic mt-0.5">
                          Drafted alignment for {jobAnalysis?.job_title} at {jobAnalysis?.company_name || 'the target organisation'}
                        </p>
                      </div>

                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) => setCoverLetter(e.currentTarget.innerText)}
                        className="outline-none text-slate-800 text-[10pt] leading-relaxed font-serif whitespace-pre-wrap text-justify min-h-[420px]"
                        style={{ fontFamily: "'Times New Roman', Times, serif" }}
                      >
                        {coverLetter}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Cover Letter Control row */}
              <div className="flex gap-3 w-full max-w-[595px]">
                <Button
                  variant="ghost"
                  className="shrink-0 aspect-square p-3"
                  onClick={generateCoverLetterHandler}
                  disabled={loadingCover}
                  title="Regenerate Cover Letter"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingCover ? 'animate-spin' : ''}`} />
                </Button>
                <Button
                  variant="secondary"
                  className="flex-1 py-3 text-xs flex items-center justify-center gap-2"
                  onClick={handleCopyLetter}
                >
                  {copiedLetter ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLetter ? 'Copied' : 'Copy Text'}</span>
                </Button>
                <Button variant="primary" className="flex-1 py-3 text-xs" onClick={exportCoverLetterDOCX} disabled={loadingCover}>
                  Download Word (DOCX)
                </Button>
              </div>
            </div>
          )}

          {/* TAB 3: ROLE CHEAT SHEET VIEW */}
          {activeTab === 'cheat' && (
            <div className="space-y-6 animate-in fade-in duration-300 text-left">
              
              {loadingCheat ? (
                /* Pulsing list loader */
                <div className="space-y-4">
                  <div className="h-10 bg-[#141720] rounded-xl w-1/4 animate-pulse" />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="h-32 bg-[#141720] rounded-xl animate-pulse" />
                    <div className="h-32 bg-[#141720] rounded-xl animate-pulse" />
                  </div>
                </div>
              ) : cheatSheet ? (
                <div className="space-y-8">
                  
                  {/* Title banner */}
                  <div className="bg-[#1C2030] border border-[#252A3D] rounded-2xl p-5 flex items-center justify-between shadow-md">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#6366F1]/10 rounded-xl border border-[#6366F1]/30 flex items-center justify-center text-[#6366F1]">
                        <HelpCircle className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-white tracking-tight">🔒 For Your Eyes Only</h2>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5">
                          Confidential Interview Prep & Strategic Positioning Brief.
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-[#F59E0B]/10 rounded-full text-[9px] text-[#F59E0B] font-black uppercase tracking-wider">
                      Intel Mode
                    </span>
                  </div>

                  {/* Section 1: Probable Interview Questions */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-extrabold text-[#818CF8] uppercase tracking-wider">
                      Strategic Behavioral Questions ({cheatSheet.probable_questions.length})
                    </h3>
                    <div className="space-y-3">
                      {cheatSheet.probable_questions.map((qText, index) => {
                        const isOpen = expandedQuestion === index;
                        const matchingStory = cheatSheet.best_stories?.[index] || cheatSheet.best_stories?.[0];
                        
                        return (
                          <div
                            key={index}
                            className="border border-[#252A3D] bg-[#141720]/40 rounded-xl overflow-hidden transition-all hover:border-[#6366F1]/30"
                          >
                            <button
                              onClick={() => setExpandedQuestion(isOpen ? null : index)}
                              className="w-full flex items-center justify-between p-4 text-xs text-[#F1F5F9] font-bold text-left hover:bg-[#1C2030]/20"
                            >
                              <span className="flex items-start gap-3">
                                <span className="font-mono text-[#6366F1]">0{index + 1}.</span>
                                <span className="leading-relaxed">{qText}</span>
                              </span>
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4 text-[#94A3B8]" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
                              )}
                            </button>

                            {isOpen && matchingStory && (
                              <div className="px-4 pb-4 border-t border-[#252A3D] bg-[#141720]/80 pt-3.5 space-y-3 animate-in slide-in-from-top-2 duration-200">
                                <div className="flex justify-between items-center">
                                  <span className="px-2 py-0.5 bg-[#6366F1]/10 rounded text-[9px] text-[#818CF8] font-bold uppercase tracking-wider">
                                    Recommended Story Type: {matchingStory.question_type}
                                  </span>
                                  <span className="text-[10px] text-[#94A3B8] font-medium">
                                    Project: {matchingStory.project_or_role}
                                  </span>
                                </div>
                                <div className="space-y-2">
                                  <span className="text-[10px] font-bold text-[#10B981] uppercase tracking-wider block">
                                    Suggested Talking Points (STAR Method):
                                  </span>
                                  <ul className="space-y-1.5 text-[11px] text-[#94A3B8] list-disc pl-4 leading-relaxed">
                                    {matchingStory.talking_points?.map((tp: string, tpIdx: number) => (
                                      <li key={tpIdx}>{tp}</li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 2: Best Stories Accordion */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-extrabold text-[#818CF8] uppercase tracking-wider">
                      Your Anchor Response Ledgers
                    </h3>
                    <div className="space-y-3">
                      {cheatSheet.best_stories?.slice(0, 3).map((story, index) => {
                        const isOpen = expandedStory === index;
                        return (
                          <div
                            key={index}
                            className="border border-[#252A3D] bg-[#141720]/40 rounded-xl overflow-hidden transition-all hover:border-[#6366F1]/30"
                          >
                            <button
                              onClick={() => setExpandedStory(isOpen ? null : index)}
                              className="w-full flex items-center justify-between p-4 text-xs text-[#F1F5F9] font-bold text-left hover:bg-[#1C2030]/20"
                            >
                              <span className="flex items-center gap-3">
                                <Briefcase className="w-4 h-4 text-[#818CF8]" />
                                <span>
                                  {story.question_type} —{' '}
                                  <span className="text-[#94A3B8] font-normal">{story.project_or_role}</span>
                                </span>
                              </span>
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4 text-[#94A3B8]" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
                              )}
                            </button>

                            {isOpen && (
                              <div className="px-4 pb-4 border-t border-[#252A3D] bg-[#090A0F]/50 pt-3.5 space-y-2 animate-in slide-in-from-top-2 duration-200">
                                <span className="text-[10px] font-bold text-[#818CF8] uppercase tracking-wider">
                                  STAR Accomplishments Checklist:
                                </span>
                                <div className="grid grid-cols-1 gap-2">
                                  {story.talking_points?.map((tp: string, tpIdx: number) => (
                                    <div
                                      key={tpIdx}
                                      className="p-3 bg-[#1C2030]/30 border border-[#252A3D] rounded-lg text-[11px] text-[#94A3B8] leading-relaxed"
                                    >
                                      {tp}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 3: Company Intelligence Signals (2-column Grid) */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-extrabold text-[#818CF8] uppercase tracking-wider">
                      Cultural Alignment & Intel Signals
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {cheatSheet.company_intel_signals?.map((signal, index) => {
                        const icons = [
                          <Lightbulb className="w-4 h-4 text-[#F59E0B]" />,
                          <Target className="w-4 h-4 text-[#EF4444]" />,
                          <Briefcase className="w-4 h-4 text-[#10B981]" />,
                          <Users className="w-4 h-4 text-[#6366F1]" />,
                        ];
                        const icon = icons[index % icons.length];

                        return (
                          <div
                            key={index}
                            className="p-4 border border-[#252A3D] bg-[#141720]/40 rounded-xl flex items-start gap-3.5 transition-all hover:border-[#6366F1]/20"
                          >
                            <div className="p-2 bg-slate-800/50 rounded-lg shrink-0 mt-0.5">{icon}</div>
                            <div className="space-y-1">
                              <span className="text-[10px] font-extrabold text-white uppercase tracking-wider block">
                                Signal Token 0{index + 1}
                              </span>
                              <p className="text-[11px] text-[#94A3B8] leading-relaxed">{signal}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                </div>
              ) : (
                <div className="text-center py-12 text-[#94A3B8]">
                  No cheat sheet found. Please reload or regenerate.
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
