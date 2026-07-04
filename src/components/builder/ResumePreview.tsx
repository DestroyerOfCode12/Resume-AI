import React, { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { Sparkles, FileText, CheckCircle } from 'lucide-react';

export const ResumePreview: React.FC = () => {
  const { tailoredResume, atsPersona } = useAppStore();
  const [viewMode, setViewMode] = useState<'preview' | 'plain'>('preview');
  const [highlightKeywords, setHighlightKeywords] = useState(false);

  if (!tailoredResume) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 h-full min-h-[400px]">
        <div className="w-full max-w-[595px] h-[842px] border border-dashed border-[#252A3D] rounded-2xl flex flex-col items-center justify-center p-6 text-center bg-[#141720]/20">
          <div className="w-12 h-12 bg-[#6366F1]/10 rounded-xl border border-[#6366F1]/20 flex items-center justify-center mb-4">
            <FileText className="w-6 h-6 text-[#6366F1]" />
          </div>
          <h3 className="text-sm font-bold text-[#F1F5F9]">Tailored Resume Preview</h3>
          <p className="text-xs text-[#94A3B8] mt-1 max-w-[280px]">
            Input a job description and click "Tailor My Resume" to generate and preview your live document.
          </p>
        </div>
      </div>
    );
  }

  // Exact keywords used from store
  const keywords = tailoredResume.ats_keywords_used || [];

  // Safe keyword highlighing helper that returns React elements
  const highlightText = (text: string) => {
    if (!highlightKeywords || !keywords || keywords.length === 0) return text;

    const escaped = keywords
      .map((kw) => kw.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&'))
      .filter(Boolean);
    if (escaped.length === 0) return text;

    const regex = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');
    const parts = text.split(regex);

    return (
      <>
        {parts.map((part, i) => {
          const isMatch = keywords.some((kw) => kw.toLowerCase() === part.toLowerCase());
          return isMatch ? (
            <mark
              key={i}
              className="bg-transparent text-inherit underline decoration-[#10B981] decoration-2 font-medium"
            >
              {part}
            </mark>
          ) : (
            part
          );
        })}
      </>
    );
  };

  // Plain Text Version (with newlines)
  const renderPlainText = () => {
    const contactRow = [
      tailoredResume.selected_experience?.[0]?.company ? 'Resume' : '',
      'info@resumeengine.local',
    ].filter(Boolean).join(' | ');

    let plain = `====================================================\n`;
    plain += `TAILORED RESUME\n`;
    plain += `====================================================\n\n`;
    plain += `SUMMARY\n`;
    plain += `${tailoredResume.tailored_summary}\n\n`;
    plain += `EXPERIENCE\n`;
    
    tailoredResume.selected_experience.forEach((exp) => {
      plain += `\n${exp.role.toUpperCase()} - ${exp.company.toUpperCase()} (${exp.startDate} - ${exp.endDate})\n`;
      exp.bullets.forEach((bullet) => {
        plain += `• ${bullet}\n`;
      });
    });

    plain += `\nSKILLS\n`;
    plain += `Technical: ${tailoredResume.selected_skills.technical.join(', ')}\n`;
    plain += `Tools & Platforms: ${tailoredResume.selected_skills.tools.join(', ')}\n`;
    plain += `Methodologies: ${tailoredResume.selected_skills.methodologies.join(', ')}\n`;

    return plain;
  };

  const atsScore = tailoredResume.compliance_score || 0;
  const impactScore = tailoredResume.impact_score || 0;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[#10B981]';
    if (score >= 60) return 'text-[#F59E0B]';
    return 'text-[#EF4444]';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-[#10B981]/10 border-[#10B981]/20';
    if (score >= 60) return 'bg-[#F59E0B]/10 border-[#F59E0B]/20';
    return 'bg-[#EF4444]/10 border-[#EF4444]/20';
  };

  return (
    <div className="flex-1 flex flex-col items-center p-6 overflow-y-auto h-full max-h-screen select-text">
      
      {/* Top Controls Bar */}
      <div className="w-full max-w-[595px] flex flex-col gap-4 mb-6 shrink-0">
        
        {/* Score Badges */}
        <div className="grid grid-cols-2 gap-3">
          <div className={`p-3 border rounded-xl flex flex-col justify-between ${getScoreBg(atsScore)}`}>
            <div className="flex items-center justify-between text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              <span>ATS Alignment Score</span>
              <span className={`font-mono text-sm ${getScoreColor(atsScore)}`}>{atsScore}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-800/50 rounded-full overflow-hidden mt-2">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  atsScore >= 80 ? 'bg-[#10B981]' : atsScore >= 60 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]'
                }`}
                style={{ width: `${atsScore}%` }}
              />
            </div>
          </div>

          <div className={`p-3 border rounded-xl flex flex-col justify-between ${getScoreBg(impactScore)}`}>
            <div className="flex items-center justify-between text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
              <span>Metric Impact Score</span>
              <span className={`font-mono text-sm ${getScoreColor(impactScore)}`}>{impactScore}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-800/50 rounded-full overflow-hidden mt-2">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  impactScore >= 80 ? 'bg-[#10B981]' : impactScore >= 60 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]'
                }`}
                style={{ width: `${impactScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* View and Keyword Toggles */}
        <div className="flex items-center justify-between bg-[#141720] border border-[#252A3D] p-1.5 rounded-xl text-xs">
          {/* Toggle View Mode */}
          <div className="flex gap-1.5">
            <button
              onClick={() => setViewMode('preview')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewMode === 'preview' ? 'bg-[#6366F1] text-white shadow' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              Document Preview
            </button>
            <button
              onClick={() => setViewMode('plain')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                viewMode === 'plain' ? 'bg-[#6366F1] text-white shadow' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              Plain ATS Text
            </button>
          </div>

          {/* Keyword Highlight Toggle */}
          {viewMode === 'preview' && (
            <label className="flex items-center gap-2 cursor-pointer select-none px-2 font-medium text-[#94A3B8] hover:text-[#F1F5F9]">
              <input
                type="checkbox"
                checked={highlightKeywords}
                onChange={(e) => setHighlightKeywords(e.target.checked)}
                className="rounded border-[#252A3D] bg-[#0D0F17] text-[#6366F1] focus:ring-[#6366F1] focus:ring-offset-0"
              />
              <span>Highlight Keywords ({keywords.length})</span>
            </label>
          )}
        </div>
      </div>

      {/* A4 Paper Canvas wrapped in horizontal scroll for mobile viewports */}
      <div className="w-full overflow-x-auto pb-4 flex justify-start sm:justify-center">
        {viewMode === 'preview' ? (
        <div
          id="resume-preview-card"
          className="w-full max-w-[595px] min-h-[842px] bg-white text-[#1A1A1A] px-12 py-10 shadow-2xl border border-slate-200/50 flex flex-col justify-between shrink-0 overflow-visible text-left"
          style={{ fontFamily: "'Times New Roman', Times, serif" }}
        >
          <div>
            {/* Header */}
            <div className="text-center pb-4 border-b border-slate-200">
              <h1 className="text-xl font-bold tracking-normal leading-none mb-1">
                {useAppStore.getState().vault?.personal?.fullName || 'Candidate Name'}
              </h1>
              <p className="text-xs text-slate-600 mb-2 font-serif italic">
                {useAppStore.getState().vault?.personal?.headline || 'Professional Headline'}
              </p>
              <div className="text-[9pt] text-slate-500 flex justify-center flex-wrap gap-x-2 gap-y-0.5 font-sans">
                <span>{useAppStore.getState().vault?.personal?.email}</span>
                <span>•</span>
                <span>{useAppStore.getState().vault?.personal?.phone}</span>
                <span>•</span>
                <span>{useAppStore.getState().vault?.personal?.location}</span>
                {useAppStore.getState().vault?.personal?.linkedIn && (
                  <>
                    <span>•</span>
                    <span>{useAppStore.getState().vault?.personal?.linkedIn}</span>
                  </>
                )}
              </div>
            </div>

            {/* Executive Summary */}
            <div className="mt-4">
              <h3
                className={`text-[9pt] font-black tracking-[0.12em] uppercase text-slate-600 mb-1.5 ${
                  atsPersona === 'modern' ? 'border-l-[3px] border-[#6366F1] pl-2' : ''
                }`}
              >
                Professional Summary
              </h3>
              <p className="text-[10pt] leading-relaxed text-justify text-slate-800">
                {highlightText(tailoredResume.tailored_summary)}
              </p>
            </div>

            {/* Experience */}
            <div className="mt-4">
              <h3
                className={`text-[9pt] font-black tracking-[0.12em] uppercase text-slate-600 mb-2 ${
                  atsPersona === 'modern' ? 'border-l-[3px] border-[#6366F1] pl-2' : ''
                }`}
              >
                Experience
              </h3>
              <div className="space-y-4">
                {tailoredResume.selected_experience.map((exp, idx) => (
                  <div key={idx} className="text-[10pt]">
                    <div className="flex justify-between items-baseline font-bold text-slate-900">
                      <span>
                        {exp.role} <span className="font-normal text-slate-500">| {exp.company}</span>
                      </span>
                      <span className="font-sans text-[8.5pt] text-slate-500 font-medium">
                        {exp.startDate} – {exp.endDate}
                      </span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-800">
                      {exp.bullets.map((bText, bIdx) => (
                        <li key={bIdx} className="leading-snug text-justify pl-0.5">
                          {highlightText(bText)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Projects */}
            {tailoredResume.selected_projects && tailoredResume.selected_projects.length > 0 && (
              <div className="mt-4">
                <h3
                  className={`text-[9pt] font-black tracking-[0.12em] uppercase text-slate-600 mb-2 ${
                    atsPersona === 'modern' ? 'border-l-[3px] border-[#6366F1] pl-2' : ''
                  }`}
                >
                  Key Projects
                </h3>
                <div className="space-y-3">
                  {tailoredResume.selected_projects.map((proj, idx) => (
                    <div key={idx} className="text-[10pt]">
                      <div className="font-bold text-slate-900 mb-0.5">{proj.title}</div>
                      <p className="text-slate-700 leading-snug mb-1 text-justify">
                        {highlightText(proj.description)}
                      </p>
                      {proj.outcomes && proj.outcomes.length > 0 && (
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-800">
                          {proj.outcomes.map((out, oIdx) => (
                            <li key={oIdx} className="leading-snug text-justify pl-0.5">
                              {highlightText(out)}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Skills */}
            <div className="mt-4">
              <h3
                className={`text-[9pt] font-black tracking-[0.12em] uppercase text-slate-600 mb-1.5 ${
                  atsPersona === 'modern' ? 'border-l-[3px] border-[#6366F1] pl-2' : ''
                }`}
              >
                Core Skills
              </h3>
              <div className="text-[10pt] leading-normal text-slate-800 space-y-0.5">
                <div>
                  <span className="font-bold">Technical Competencies:</span>{' '}
                  {highlightText(tailoredResume.selected_skills.technical.join(', '))}
                </div>
                <div>
                  <span className="font-bold">Tools & Platforms:</span>{' '}
                  {highlightText(tailoredResume.selected_skills.tools.join(', '))}
                </div>
                <div>
                  <span className="font-bold">Methodologies & frameworks:</span>{' '}
                  {highlightText(tailoredResume.selected_skills.methodologies.join(', '))}
                </div>
              </div>
            </div>

            {/* Education */}
            {useAppStore.getState().vault?.education && useAppStore.getState().vault!.education.length > 0 && (
              <div className="mt-4">
                <h3
                  className={`text-[9pt] font-black tracking-[0.12em] uppercase text-slate-600 mb-1.5 ${
                    atsPersona === 'modern' ? 'border-l-[3px] border-[#6366F1] pl-2' : ''
                  }`}
                >
                  Education
                </h3>
                <div className="space-y-1 text-[10pt] text-slate-800">
                  {useAppStore.getState().vault!.education.map((edu, idx) => (
                    <div key={idx} className="flex justify-between items-baseline">
                      <span>
                        <span className="font-bold">{edu.qualification}</span> in {edu.field} —{' '}
                        <span className="italic">{edu.institution}</span>
                      </span>
                      <span className="font-sans text-[8.5pt] text-slate-500 font-medium">{edu.year}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        ) : (
          /* Plain Text Area */
          <div className="w-full max-w-[595px] h-[842px] bg-slate-900 border border-[#252A3D] rounded-xl p-6 font-mono text-xs text-[#94A3B8] overflow-y-auto shrink-0 select-text text-left">
            <pre className="whitespace-pre-wrap font-mono leading-relaxed">{renderPlainText()}</pre>
          </div>
        )}
      </div>
    </div>
  );
};
