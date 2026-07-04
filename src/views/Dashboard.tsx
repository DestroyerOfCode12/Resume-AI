import React, { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { useToastStore } from '../store/useToastStore';
import { ScoreGauge } from '../components/ui/ScoreGauge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { TagInput } from '../components/ui/TagInput';
import { reformatBullet, reformatBulletDirect } from '../lib/geminiApi';
import { VaultExperience, VaultBullet } from '../types/vault';
import {
  Briefcase,
  Layers,
  Award,
  GraduationCap,
  FolderGit2,
  Settings as SettingsIcon,
  ChevronRight,
  Plus,
  Trash,
  Pencil,
  FileText,
  Calendar,
  Share2,
  FileDown,
  ChevronDown,
  Upload,
  AlertCircle,
} from 'lucide-react';

type SubSection = 'overview' | 'experience' | 'skills' | 'education' | 'projects' | 'settings';

export const Dashboard: React.FC = () => {
  const { vault, updateVaultSection, setVault, clearVault, setActiveView } = useAppStore();
  const { showToast } = useToastStore();
  const [activeSub, setActiveSub] = useState<SubSection>('overview');

  // Modal control states
  const [isEditBulletOpen, setIsEditBulletOpen] = useState(false);
  const [editingBullet, setEditingBullet] = useState<{
    roleId: string;
    bulletId: string;
    raw: string;
    xyzFormatted: string;
    metrics: string[];
    skills: string[];
  } | null>(null);

  // Experience form modal control states
  const [isAddRoleOpen, setIsAddRoleOpen] = useState(false);
  const [newRole, setNewRole] = useState({
    company: '',
    role: '',
    startDate: '',
    endDate: '',
    industry: '',
    bullets: [] as VaultBullet[],
  });

  // Project form modal control states
  const [isAddProjectOpen, setIsAddProjectOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    outcomes: [] as string[],
    techStack: [] as string[],
    year: new Date().getFullYear().toString(),
  });

  // Settings confirmation state
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [clearInput, setClearInput] = useState('');

  if (!vault) return null;

  // Calculate stats
  const totalRoles = vault.experience.length;
  let totalBullets = 0;
  let bulletsWithMetrics = 0;
  vault.experience.forEach((e) => {
    e.bullets.forEach((b) => {
      totalBullets++;
      if (b.xyzFormatted && b.xyzFormatted.trim().length > 0) {
        bulletsWithMetrics++;
      }
    });
  });

  const totalSkills =
    vault.coreSkills.technical.length +
    vault.coreSkills.tools.length +
    vault.coreSkills.methodologies.length +
    (vault.coreSkills.softSkills?.length || 0);

  const totalCerts = vault.coreSkills.certifications?.length || 0;

  // Calculation formulas for Scores (sync with onboarding)
  const calculateScores = () => {
    let filledStringFields = 0;
    let totalStringFields = 0;

    const checkString = (str: string) => {
      totalStringFields++;
      if (str && str.trim().length > 0) filledStringFields++;
    };

    checkString(vault.personal.fullName);
    checkString(vault.personal.email);
    checkString(vault.personal.phone);
    checkString(vault.personal.location);
    checkString(vault.personal.headline);
    checkString(vault.executiveSummary);
    checkString(vault.metaProfile.noticePeriod);
    checkString(vault.metaProfile.seniorityLevel);
    checkString(vault.metaProfile.workPreference);

    totalStringFields += 5;
    if (vault.coreSkills.technical.length > 0) filledStringFields++;
    if (vault.coreSkills.tools.length > 0) filledStringFields++;
    if (vault.coreSkills.methodologies.length > 0) filledStringFields++;
    if (vault.metaProfile.targetRoles.length > 0) filledStringFields++;
    if (vault.metaProfile.targetIndustries.length > 0) filledStringFields++;

    totalStringFields += 2;
    if (vault.experience.length > 0) filledStringFields++;
    if (vault.education.length > 0) filledStringFields++;

    const atsScore = Math.min(100, Math.round((filledStringFields / totalStringFields) * 100));

    const impactScore = totalBullets > 0 ? Math.round((bulletsWithMetrics / totalBullets) * 100) : 0;

    return { atsScore, impactScore };
  };

  const { atsScore, impactScore } = calculateScores();

  // Export portfolio database as JSON
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(vault, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `${vault.personal.fullName.toLowerCase().replace(/\s+/g, '_')}_master_vault.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Master Vault JSON downloaded to disk', 'success');
  };

  // Import portfolio database
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && parsed.personal && parsed.experience && parsed.coreSkills) {
          setVault(parsed);
          showToast('Master Vault successfully loaded from backup!', 'success');
        } else {
          showToast('Invalid portfolio backup file structure.', 'error');
        }
      } catch (err) {
        showToast('Error reading backup file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  // Bullet edit handlers
  const openEditBulletModal = (roleId: string, b: VaultBullet) => {
    setEditingBullet({
      roleId,
      bulletId: b.id,
      raw: b.raw,
      xyzFormatted: b.xyzFormatted || '',
      metrics: b.metrics || [],
      skills: b.skills || [],
    });
    setIsEditBulletOpen(true);
  };

  const handleRegenerateBulletXyz = async () => {
    if (!editingBullet) return;
    showToast('Running cloud metric reformatter...', 'info');
    try {
      const result = await reformatBulletDirect(editingBullet.raw);
      setEditingBullet({
        ...editingBullet,
        xyzFormatted: result,
      });
      showToast('AI reformatted bullet with metric depth!', 'success');
    } catch (err) {
      showToast('Reformatting failed', 'error');
    }
  };

  const handleSaveBullet = () => {
    if (!editingBullet) return;

    const updatedExperience = vault.experience.map((exp) => {
      if (exp.id === editingBullet.roleId) {
        const updatedBullets = exp.bullets.map((b) => {
          if (b.id === editingBullet.bulletId) {
            return {
              ...b,
              raw: editingBullet.raw,
              xyzFormatted: editingBullet.xyzFormatted,
              metrics: editingBullet.metrics,
              skills: editingBullet.skills,
            };
          }
          return b;
        });
        return { ...exp, bullets: updatedBullets };
      }
      return exp;
    });

    updateVaultSection('experience', updatedExperience);
    setIsEditBulletOpen(false);
    showToast('Bullet points updated!', 'success');
  };

  // Add new role timline handlers
  const handleAddRoleSubmit = () => {
    if (!newRole.company || !newRole.role) {
      showToast('Please fill out company and role.', 'info');
      return;
    }

    const createdRole: VaultExperience = {
      id: 'exp_' + Math.random().toString(36).slice(2, 9),
      company: newRole.company,
      role: newRole.role,
      startDate: newRole.startDate || 'Present',
      endDate: newRole.endDate || 'Present',
      industry: newRole.industry || 'General',
      bullets: newRole.bullets,
    };

    updateVaultSection('experience', [...vault.experience, createdRole]);
    setIsAddRoleOpen(false);
    setNewRole({
      company: '',
      role: '',
      startDate: '',
      endDate: '',
      industry: '',
      bullets: [],
    });
    showToast('New role added to timeline ledger', 'success');
  };

  // Add Project handlers
  const handleAddProjectSubmit = () => {
    if (!newProject.title) {
      showToast('Project title is required.', 'info');
      return;
    }

    const createdProj = {
      id: 'proj_' + Math.random().toString(36).slice(2, 9),
      title: newProject.title,
      description: newProject.description,
      outcomes: newProject.outcomes,
      techStack: newProject.techStack,
      year: newProject.year || new Date().getFullYear().toString(),
    };

    updateVaultSection('projects', [...vault.projects, createdProj]);
    setIsAddProjectOpen(false);
    setNewProject({
      title: '',
      description: '',
      outcomes: [],
      techStack: [],
      year: new Date().getFullYear().toString(),
    });
    showToast('New project registered successfully', 'success');
  };

  const handleRemoveProject = (id: string) => {
    updateVaultSection('projects', vault.projects.filter((p) => p.id !== id));
    showToast('Project deleted', 'info');
  };

  const handleRemoveRole = (id: string) => {
    updateVaultSection('experience', vault.experience.filter((e) => e.id !== id));
    showToast('Role deleted fromtimeline ledger', 'info');
  };

  // Bullet mutations direct in timeline card
  const handleDirectAddBullet = (roleId: string) => {
    const rawText = prompt('Enter a basic description of your achievement:');
    if (!rawText) return;

    const newB: VaultBullet = {
      id: 'b_' + Math.random().toString(36).slice(2, 9),
      raw: rawText,
      xyzFormatted: '',
      metrics: [],
      skills: [],
    };

    const updated = vault.experience.map((exp) => {
      if (exp.id === roleId) {
        return {
          ...exp,
          bullets: [...exp.bullets, newB],
        };
      }
      return exp;
    });

    updateVaultSection('experience', updated);
    showToast('Achievement logged. Click edit to refine with metrics!', 'success');
  };

  const handleDirectRemoveBullet = (roleId: string, bulletId: string) => {
    if (!confirm('Remove this bullet point?')) return;

    const updated = vault.experience.map((exp) => {
      if (exp.id === roleId) {
        return {
          ...exp,
          bullets: exp.bullets.filter((b) => b.id !== bulletId),
        };
      }
      return exp;
    });

    updateVaultSection('experience', updated);
    showToast('Bullet removed', 'info');
  };

  // Skills edits sync
  const handleSkillsChange = (category: 'technical' | 'tools' | 'methodologies' | 'softSkills', tags: string[]) => {
    updateVaultSection('coreSkills', {
      ...vault.coreSkills,
      [category]: tags,
    });
  };

  // Education edits sync
  const handleEduFieldChange = (idx: number, field: string, value: any) => {
    const copy = [...vault.education];
    copy[idx] = {
      ...copy[idx],
      [field]: value,
    };
    updateVaultSection('education', copy);
  };

  const handleAddEduRow = () => {
    const newEdu = {
      institution: 'Institution Name',
      qualification: 'Degree / Cert',
      field: 'Subject Area',
      year: new Date().getFullYear().toString(),
      achievements: [],
    };
    updateVaultSection('education', [...vault.education, newEdu]);
    showToast('Education slot appended!', 'info');
  };

  const handleRemoveEduRow = (idx: number) => {
    updateVaultSection('education', vault.education.filter((_, i) => i !== idx));
    showToast('Education item removed', 'info');
  };

  // Certifications edits sync
  const handleCertFieldChange = (index: number, field: 'name' | 'issuer' | 'year', value: string) => {
    const currentCerts = [...(vault.coreSkills.certifications || [])];
    currentCerts[index] = {
      ...currentCerts[index],
      [field]: value,
    };
    updateVaultSection('coreSkills', {
      ...vault.coreSkills,
      certifications: currentCerts,
    });
  };

  const handleAddCertRow = () => {
    const currentCerts = vault.coreSkills.certifications || [];
    updateVaultSection('coreSkills', {
      ...vault.coreSkills,
      certifications: [...currentCerts, { name: '', issuer: '', year: '' }],
    });
  };

  const handleRemoveCertRow = (index: number) => {
    const currentCerts = [...(vault.coreSkills.certifications || [])];
    currentCerts.splice(index, 1);
    updateVaultSection('coreSkills', {
      ...vault.coreSkills,
      certifications: currentCerts,
    });
  };

  const handleClearVaultRequest = () => {
    if (clearInput === 'CLEAR') {
      clearVault();
      setIsClearConfirmOpen(false);
      showToast('Master Vault wiped.', 'error');
    } else {
      showToast('Type CLEAR exactly to confirm.', 'info');
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row bg-[#0D0F17] overflow-hidden">
      
      {/* Inner Sub-navigation (180px) */}
      <div className="w-full md:w-52 border-b md:border-b-0 md:border-r border-[#252A3D] bg-[#141720]/30 flex flex-row md:flex-col p-4 md:py-8 md:px-4 gap-1 overflow-x-auto md:overflow-x-visible shrink-0 select-none">
        {[
          { id: 'overview', label: 'Overview', icon: Layers },
          { id: 'experience', label: 'Timeline Ledger', icon: Briefcase },
          { id: 'skills', label: 'Competencies', icon: Award },
          { id: 'education', label: 'Education', icon: GraduationCap },
          { id: 'projects', label: 'Featured Portfolios', icon: FolderGit2 },
          { id: 'settings', label: 'Control Settings', icon: SettingsIcon },
        ].map((item) => {
          const isActive = activeSub === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActiveSub(item.id as SubSection)}
              className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl text-left transition-all shrink-0 ${
                isActive
                  ? 'bg-[#6366F1]/10 text-[#818CF8] border border-[#6366F1]/30'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#1C2030]/30 border border-transparent'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Sub-panel content space */}
      <div className="flex-1 overflow-y-auto p-6 sm:p-8">
        
        {/* Subview A: OVERVIEW */}
        {activeSub === 'overview' && (
          <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
            {/* Greeting Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#252A3D] pb-5">
              <div>
                <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">
                  Welcome back, {vault.personal.fullName}
                </h2>
                <p className="text-[#94A3B8] text-xs mt-0.5">
                  Secure local master index updated at: {new Date().toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={handleExportJSON}>
                  <FileDown className="w-3.5 h-3.5 mr-1.5" /> Export DB
                </Button>
                <Button variant="primary" size="sm" onClick={() => setActiveView('builder')}>
                  Tailor New Resume →
                </Button>
              </div>
            </div>

            {/* score gauges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
              <ScoreGauge value={atsScore} label="ATS Readiness" />
              <ScoreGauge value={impactScore} label="Impact Depth" />
            </div>

            {/* STAT ROW */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              {[
                { label: 'Timeline Roles', val: totalRoles, sub: 'employment records' },
                { label: 'Logged Bullets', val: totalBullets, sub: `${bulletsWithMetrics} metrics optimized` },
                { label: 'Competencies', val: totalSkills, sub: 'cross categories' },
                { label: 'Credentials', val: totalCerts, sub: 'valid certifications' },
              ].map((card, i) => (
                <div key={i} className="bg-[#141720] border border-[#252A3D] p-4.5 rounded-xl">
                  <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                    {card.label}
                  </span>
                  <span className="text-2xl font-extrabold text-white block mt-1 leading-none">
                    {card.val}
                  </span>
                  <span className="text-[10px] text-[#818CF8] mt-1.5 block font-semibold">{card.sub}</span>
                </div>
              ))}
            </div>

            {/* Quick Summary card */}
            <div className="border border-[#252A3D] bg-[#141720] rounded-xl p-5 space-y-3">
              <div className="flex justify-between items-center border-b border-[#252A3D] pb-3">
                <span className="text-xs font-bold text-[#F1F5F9] uppercase tracking-wider">
                  Target Demographics
                </span>
                <span className="px-2.5 py-0.5 bg-[#6366F1]/10 rounded-full text-[10px] text-[#818CF8] font-bold border border-[#6366F1]/20">
                  {vault.metaProfile.seniorityLevel}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[#94A3B8] font-medium block">Job Target Role Slots:</span>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {vault.metaProfile.targetRoles.map((role) => (
                      <span key={role} className="px-2 py-0.5 bg-[#0D0F17] rounded text-[#F1F5F9] font-semibold border border-[#252A3D]">
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[#94A3B8] font-medium block">Workspace Preference:</span>
                  <div className="mt-1 text-white font-bold">{vault.metaProfile.workPreference} · {vault.metaProfile.noticePeriod} Notice</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Subview B: EXPERIENCE TIMELINE */}
        {activeSub === 'experience' && (
          <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
            <div className="flex justify-between items-center pb-4 border-b border-[#252A3D]">
              <div>
                <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Timeline Ledger</h2>
                <p className="text-[#94A3B8] text-xs">Chronological job registry and impact tracking logs.</p>
              </div>
              <Button size="sm" variant="primary" onClick={() => setIsAddRoleOpen(true)}>
                <Plus className="w-4 h-4 mr-1" /> Add Role
              </Button>
            </div>

            <div className="space-y-6 relative pl-4 border-l-2 border-[#252A3D]">
              {vault.experience.map((exp) => (
                <div key={exp.id} className="relative bg-[#141720] border border-[#252A3D] rounded-2xl p-6 hover:border-[#6366F1]/40 transition-all group">
                  {/* Timeline dot */}
                  <div className="absolute -left-[23px] top-7 w-3.5 h-3.5 bg-[#6366F1] border-4 border-[#0D0F17] rounded-full group-hover:scale-110 transition-transform" />
                  
                  {/* Header */}
                  <div className="flex justify-between items-start gap-4 flex-wrap pb-3 border-b border-[#252A3D]/60 mb-4">
                    <div>
                      <h3 className="text-md font-extrabold text-[#F1F5F9] group-hover:text-[#818CF8] transition-colors">
                        {exp.role}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-white font-bold">{exp.company}</span>
                        <span className="text-[10px] bg-[#1C2030] border border-[#252A3D] text-[#94A3B8] px-2 py-0.5 rounded-full uppercase">
                          {exp.industry}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-[#1C2030] rounded-lg border border-[#252A3D] text-[10px] text-[#94A3B8] font-bold">
                        {exp.startDate} - {exp.endDate}
                      </span>
                      <button
                        onClick={() => handleRemoveRole(exp.id)}
                        className="text-[#94A3B8] hover:text-[#EF4444] p-1.5 rounded-lg hover:bg-[#1C2030]/50 transition-colors"
                        title="Delete Role"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Bullet Achievements */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-bold text-[#818CF8] uppercase tracking-wider">
                        Key Deliverables & Core Metrics
                      </span>
                      <button
                        onClick={() => handleDirectAddBullet(exp.id)}
                        className="text-[10px] text-[#10B981] font-semibold hover:underline flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> Add achievement
                      </button>
                    </div>

                    <div className="space-y-3">
                      {exp.bullets.map((b) => (
                        <div
                          key={b.id}
                          className="group/b border border-[#252A3D]/40 hover:border-[#6366F1]/20 bg-[#0D0F17]/30 p-3 rounded-xl transition-all relative flex flex-col justify-between"
                        >
                          {/* Bullet Tools */}
                          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-0 group-hover/b:opacity-100 transition-opacity">
                            <button
                              onClick={() => openEditBulletModal(exp.id, b)}
                              className="text-[#94A3B8] hover:text-[#6366F1] p-1 bg-[#141720] rounded border border-[#252A3D] transition-all"
                              title="Edit/Optimize Bullet"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleDirectRemoveBullet(exp.id, b.id)}
                              className="text-[#94A3B8] hover:text-[#EF4444] p-1 bg-[#141720] rounded border border-[#252A3D] transition-all"
                              title="Remove Bullet"
                            >
                              <Trash className="w-3 h-3" />
                            </button>
                          </div>

                          <p className="text-xs text-[#F1F5F9] leading-relaxed pr-16 font-semibold">
                            {b.xyzFormatted || b.raw}
                          </p>

                          {!b.xyzFormatted && (
                            <div className="mt-1.5 flex items-center gap-1.5 px-2 py-1 bg-[#F59E0B]/5 border border-[#F59E0B]/10 rounded-lg text-[9px] text-[#F59E0B] w-fit font-bold">
                              <AlertCircle className="w-3 h-3 shrink-0" />
                              Lacks quantifiable metric. Click edit to optimize!
                            </div>
                          )}

                          {/* Skills & Metrics Sub-row */}
                          {(b.skills?.length > 0 || b.metrics?.length > 0) && (
                            <div className="flex flex-wrap gap-1 mt-2.5 pt-2 border-t border-[#252A3D]/30">
                              {b.metrics?.map((m, idx) => (
                                <span key={idx} className="px-1.5 py-0.5 bg-[#10B981]/10 border border-[#10B981]/20 rounded text-[9px] text-[#10B981] font-mono">
                                  {m}
                                </span>
                              ))}
                              {b.skills?.map((s, idx) => (
                                <span key={idx} className="px-1.5 py-0.5 bg-[#6366F1]/10 border border-[#6366F1]/20 rounded text-[9px] text-[#818CF8] font-semibold">
                                  {s}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      {exp.bullets.length === 0 && (
                        <p className="text-xs text-[#94A3B8]/40 italic text-center py-4 bg-[#0D0F17]/20 rounded-xl">
                          No achievement statements logged yet. Click Add achievement to log your first one.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Subview C: COMPETENCIES */}
        {activeSub === 'skills' && (
          <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Competencies & Accreditations</h2>
              <p className="text-[#94A3B8] text-xs">Configure taxonomy catalogs to drive ATS compliance searches.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#141720] border border-[#252A3D] rounded-2xl p-5 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#818CF8] uppercase tracking-wider mb-2">
                    Core Technical stack
                  </label>
                  <TagInput
                    tags={vault.coreSkills.technical || []}
                    onChange={(tags) => handleSkillsChange('technical', tags)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#818CF8] uppercase tracking-wider mb-2">
                    Tools & Platforms
                  </label>
                  <TagInput
                    tags={vault.coreSkills.tools || []}
                    onChange={(tags) => handleSkillsChange('tools', tags)}
                  />
                </div>
              </div>

              <div className="bg-[#141720] border border-[#252A3D] rounded-2xl p-5 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#818CF8] uppercase tracking-wider mb-2">
                    Methodologies
                  </label>
                  <TagInput
                    tags={vault.coreSkills.methodologies || []}
                    onChange={(tags) => handleSkillsChange('methodologies', tags)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#818CF8] uppercase tracking-wider mb-2">
                    Management & Soft Skills
                  </label>
                  <TagInput
                    tags={vault.coreSkills.softSkills || []}
                    onChange={(tags) => handleSkillsChange('softSkills', tags)}
                  />
                </div>
              </div>
            </div>

            {/* Certifications ledger */}
            <div className="bg-[#141720] border border-[#252A3D] rounded-2xl p-5">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-bold text-[#F1F5F9] uppercase tracking-wider">
                  Accreditations & Certifications
                </span>
                <button
                  type="button"
                  onClick={handleAddCertRow}
                  className="text-xs text-[#10B981] font-semibold hover:underline flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add Accreditation Row
                </button>
              </div>

              <div className="border border-[#252A3D] rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#1C2030] text-[10px] text-[#94A3B8] uppercase font-bold tracking-wider">
                      <th className="p-3 border-b border-[#252A3D]">Name</th>
                      <th className="p-3 border-b border-[#252A3D]">Issuing Body</th>
                      <th className="p-3 border-b border-[#252A3D] w-24">Year Obtained</th>
                      <th className="p-3 border-b border-[#252A3D] w-12"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(vault.coreSkills.certifications || []).map((cert, index) => (
                      <tr key={index} className="border-b border-[#252A3D] hover:bg-[#1C2030]/20">
                        <td className="p-2">
                          <input
                            type="text"
                            value={cert.name}
                            onChange={(e) => handleCertFieldChange(index, 'name', e.target.value)}
                            className="w-full bg-transparent p-2 text-white font-semibold outline-none focus:bg-[#0D0F17] rounded"
                            placeholder="e.g. CKA"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={cert.issuer}
                            onChange={(e) => handleCertFieldChange(index, 'issuer', e.target.value)}
                            className="w-full bg-transparent p-2 text-[#94A3B8] outline-none focus:bg-[#0D0F17] rounded"
                            placeholder="e.g. Cloud Native Computing"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={cert.year}
                            onChange={(e) => handleCertFieldChange(index, 'year', e.target.value)}
                            className="w-full bg-transparent p-2 text-white outline-none focus:bg-[#0D0F17] rounded text-center"
                            placeholder="2023"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveCertRow(index)}
                            className="text-[#94A3B8] hover:text-[#EF4444] p-1.5 rounded hover:bg-[#1C2030]"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(vault.coreSkills.certifications || []).length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-[#94A3B8]/40 italic">
                          No accreditations registered.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Subview D: EDUCATION */}
        {activeSub === 'education' && (
          <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
            <div className="flex justify-between items-center pb-4 border-b border-[#252A3D]">
              <div>
                <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Academic Records</h2>
                <p className="text-[#94A3B8] text-xs">Degrees, institutions, and specific project achievements.</p>
              </div>
              <Button size="sm" variant="primary" onClick={handleAddEduRow}>
                <Plus className="w-4 h-4 mr-1" /> Add Record
              </Button>
            </div>

            <div className="space-y-4">
              {vault.education.map((edu, idx) => (
                <div key={idx} className="bg-[#141720] border border-[#252A3D] rounded-2xl p-5 relative group">
                  <button
                    onClick={() => handleRemoveEduRow(idx)}
                    className="absolute top-4 right-4 text-[#94A3B8] hover:text-[#EF4444] p-1.5 rounded-lg hover:bg-[#1C2030] transition-colors"
                  >
                    <Trash className="w-4 h-4" />
                  </button>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                    <div className="md:col-span-2 space-y-3">
                      <div>
                        <label className="block text-[9px] font-bold text-[#94A3B8] uppercase">Institution</label>
                        <input
                          type="text"
                          value={edu.institution}
                          onChange={(e) => handleEduFieldChange(idx, 'institution', e.target.value)}
                          className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2 text-white font-bold mt-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-[#94A3B8] uppercase">Field of study</label>
                        <input
                          type="text"
                          value={edu.field}
                          onChange={(e) => handleEduFieldChange(idx, 'field', e.target.value)}
                          className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2 text-[#94A3B8] mt-1"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[9px] font-bold text-[#94A3B8] uppercase">Qualification / Degree</label>
                        <input
                          type="text"
                          value={edu.qualification}
                          onChange={(e) => handleEduFieldChange(idx, 'qualification', e.target.value)}
                          className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2 text-white mt-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-[#94A3B8] uppercase">Year Completed</label>
                        <input
                          type="text"
                          value={edu.year}
                          onChange={(e) => handleEduFieldChange(idx, 'year', e.target.value)}
                          className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2 text-white mt-1 text-center"
                        />
                      </div>
                    </div>

                    <div className="md:col-span-4 mt-2">
                      <label className="block text-[9px] font-bold text-[#94A3B8] uppercase mb-1.5">Notable Honors & Projects</label>
                      <TagInput
                        tags={edu.achievements || []}
                        onChange={(tags) => handleEduFieldChange(idx, 'achievements', tags)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Subview E: FEATURED PORTFOLIO PROJECTS */}
        {activeSub === 'projects' && (
          <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
            <div className="flex justify-between items-center pb-4 border-b border-[#252A3D]">
              <div>
                <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Featured Portfolios</h2>
                <p className="text-[#94A3B8] text-xs">Self-contained developer products, migrations, and cost pipelines.</p>
              </div>
              <Button size="sm" variant="primary" onClick={() => setIsAddProjectOpen(true)}>
                <Plus className="w-4 h-4 mr-1" /> Add Project
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vault.projects.map((proj) => (
                <div key={proj.id} className="bg-[#141720] border border-[#252A3D] rounded-2xl p-5 relative group flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-3">
                      <h3 className="text-sm font-extrabold text-[#F1F5F9]">{proj.title}</h3>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 bg-[#1C2030] text-[10px] text-white font-mono rounded border border-[#252A3D]">
                          {proj.year}
                        </span>
                        <button
                          onClick={() => handleRemoveProject(proj.id)}
                          className="text-[#94A3B8] hover:text-[#EF4444] p-1.5 rounded hover:bg-[#1C2030]/50"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#94A3B8] leading-relaxed mt-2">{proj.description}</p>
                    
                    {proj.outcomes?.length > 0 && (
                      <div className="mt-4">
                        <span className="text-[9px] font-bold text-[#818CF8] uppercase tracking-wider block mb-1">
                          Measurable Outcomes
                        </span>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#94A3B8] leading-relaxed">
                          {proj.outcomes.map((out, oIdx) => (
                            <li key={oIdx}>{out}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {proj.techStack?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-4 pt-3 border-t border-[#252A3D]/40">
                      {proj.techStack.map((stack) => (
                        <span key={stack} className="px-1.5 py-0.5 bg-[#0D0F17] border border-[#252A3D] rounded text-[10px] text-white font-mono">
                          {stack}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Subview F: CONTROL SETTINGS */}
        {activeSub === 'settings' && (
          <div className="space-y-6 max-w-2xl animate-in fade-in duration-200">
            <div>
              <h2 className="text-xl font-bold text-[#F1F5F9] tracking-tight">Control Settings</h2>
              <p className="text-[#94A3B8] text-xs">Configure profile fields, local indexing, and security parameters.</p>
            </div>

            {/* Personal Profile Form */}
            <div className="bg-[#141720] border border-[#252A3D] rounded-2xl p-6 space-y-4">
              <span className="text-xs font-bold text-[#F1F5F9] uppercase tracking-wider block border-b border-[#252A3D] pb-2">
                Personal Ledger Data
              </span>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[#94A3B8] font-bold">Full Professional Name</label>
                  <input
                    type="text"
                    value={vault.personal.fullName}
                    onChange={(e) =>
                      updateVaultSection('personal', { ...vault.personal, fullName: e.target.value })
                    }
                    className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white focus:border-[#6366F1] focus:outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] font-bold">Headline Title</label>
                  <input
                    type="text"
                    value={vault.personal.headline}
                    onChange={(e) =>
                      updateVaultSection('personal', { ...vault.personal, headline: e.target.value })
                    }
                    className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white focus:border-[#6366F1] focus:outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] font-bold">Contact Email Address</label>
                  <input
                    type="email"
                    value={vault.personal.email}
                    onChange={(e) =>
                      updateVaultSection('personal', { ...vault.personal, email: e.target.value })
                    }
                    className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] font-bold">Mobile Phone</label>
                  <input
                    type="text"
                    value={vault.personal.phone}
                    onChange={(e) =>
                      updateVaultSection('personal', { ...vault.personal, phone: e.target.value })
                    }
                    className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] font-bold">Geographic Location</label>
                  <input
                    type="text"
                    value={vault.personal.location}
                    onChange={(e) =>
                      updateVaultSection('personal', { ...vault.personal, location: e.target.value })
                    }
                    className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[#94A3B8] font-bold">LinkedIn URL</label>
                  <input
                    type="text"
                    value={vault.personal.linkedIn}
                    onChange={(e) =>
                      updateVaultSection('personal', { ...vault.personal, linkedIn: e.target.value })
                    }
                    className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white focus:border-[#6366F1] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Backups & Overwrites */}
            <div className="bg-[#141720] border border-[#252A3D] rounded-2xl p-6 space-y-4">
              <span className="text-xs font-bold text-[#F1F5F9] uppercase tracking-wider block border-b border-[#252A3D] pb-2">
                Local Index Terminal Backups
              </span>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button variant="secondary" onClick={handleExportJSON} className="flex-1">
                  <FileDown className="w-4 h-4 mr-2" /> Download Backup JSON
                </Button>
                <label className="flex-1 flex items-center justify-center border border-[#252A3D] hover:border-[#6366F1]/50 bg-[#0D0F17] rounded-xl px-4 py-2.5 text-xs text-[#F1F5F9] font-semibold cursor-pointer transition-colors active:scale-98">
                  <Upload className="w-4 h-4 mr-2 text-[#94A3B8]" /> Upload Backup JSON
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleImportJSON}
                  />
                </label>
              </div>
            </div>

            {/* Destruction Zone */}
            <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6 space-y-3">
              <span className="text-xs font-bold text-[#EF4444] uppercase tracking-wider block">
                Destructive Procedures
              </span>
              <p className="text-xs text-[#94A3B8]">
                Wiping local cache permanently deletes your resume metadata vault, requiring a full onboarding rebuild.
              </p>
              <Button variant="danger" size="sm" onClick={() => setIsClearConfirmOpen(true)}>
                Permanently Clear Vault
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: EDIT BULLET MODAL */}
      <Modal
        isOpen={isEditBulletOpen}
        onClose={() => setIsEditBulletOpen(false)}
        title="Optimize Achievement Statement"
      >
        {editingBullet && (
          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1">
                Raw Achievement
              </label>
              <textarea
                value={editingBullet.raw}
                onChange={(e) => setEditingBullet({ ...editingBullet, raw: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] text-[#F1F5F9] text-xs p-3 rounded-xl focus:border-[#6366F1] focus:outline-none"
                rows={3}
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">
                  X-Y-Z Formatted Achievement Statement
                </label>
                <button
                  onClick={handleRegenerateBulletXyz}
                  className="text-[10px] text-[#6366F1] font-bold hover:underline flex items-center gap-1"
                >
                  Regenerate with AI
                </button>
              </div>
              <textarea
                value={editingBullet.xyzFormatted}
                onChange={(e) => setEditingBullet({ ...editingBullet, xyzFormatted: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] text-[#10B981] font-medium text-xs p-3 rounded-xl focus:border-[#10B981] focus:outline-none"
                rows={3}
                placeholder="Click regenerate to structure as an X-Y-Z metric formula"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1.5">
                  Core Metrics
                </label>
                <TagInput
                  tags={editingBullet.metrics}
                  onChange={(tags) => setEditingBullet({ ...editingBullet, metrics: tags })}
                  placeholder="e.g. 38% costs, 40 microservices"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1.5">
                  Extracted Skills
                </label>
                <TagInput
                  tags={editingBullet.skills}
                  onChange={(tags) => setEditingBullet({ ...editingBullet, skills: tags })}
                  placeholder="e.g. AWS, Kubernetes"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-4 border-t border-[#252A3D] mt-6">
              <Button variant="secondary" className="flex-1" onClick={() => setIsEditBulletOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" className="flex-1" onClick={handleSaveBullet}>
                Save Updates
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL 2: ADD TIMELINE ROLE MODAL */}
      <Modal
        isOpen={isAddRoleOpen}
        onClose={() => setIsAddRoleOpen(false)}
        title="Add Employment Record"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">Company</label>
              <input
                type="text"
                value={newRole.company}
                onChange={(e) => setNewRole({ ...newRole, company: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs"
                placeholder="e.g. Google"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">Role Title</label>
              <input
                type="text"
                value={newRole.role}
                onChange={(e) => setNewRole({ ...newRole, role: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs"
                placeholder="e.g. Senior Platform SRE"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">Start Date</label>
              <input
                type="text"
                value={newRole.startDate}
                onChange={(e) => setNewRole({ ...newRole, startDate: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs"
                placeholder="Jan 2022"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">End Date</label>
              <input
                type="text"
                value={newRole.endDate}
                onChange={(e) => setNewRole({ ...newRole, endDate: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs"
                placeholder="Present"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">Industry</label>
              <input
                type="text"
                value={newRole.industry}
                onChange={(e) => setNewRole({ ...newRole, industry: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs"
                placeholder="Software"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4 border-t border-[#252A3D] mt-6">
            <Button variant="secondary" className="flex-1" onClick={() => setIsAddRoleOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" className="flex-1" onClick={handleAddRoleSubmit}>
              Save Timeline Record
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL 3: ADD PROJECT MODAL */}
      <Modal
        isOpen={isAddProjectOpen}
        onClose={() => setIsAddProjectOpen(false)}
        title="Add Portfolio Project"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">Title</label>
              <input
                type="text"
                value={newProject.title}
                onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs"
                placeholder="e.g. SRE Observability Orchestrator"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">Year</label>
              <input
                type="text"
                value={newProject.year}
                onChange={(e) => setNewProject({ ...newProject, year: e.target.value })}
                className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs text-center"
                placeholder="2024"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#94A3B8] uppercase">Description</label>
            <textarea
              value={newProject.description}
              onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
              className="w-full bg-[#0D0F17] border border-[#252A3D] rounded-lg p-2.5 mt-1 text-white text-xs"
              rows={2}
              placeholder="Describe the system context and scope..."
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1.5">Measurable Outcomes</label>
            <TagInput
              tags={newProject.outcomes}
              onChange={(tags) => setNewProject({ ...newProject, outcomes: tags })}
              placeholder="e.g. reduced MTTR by 45%"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[#94A3B8] uppercase mb-1.5">Tech Stack</label>
            <TagInput
              tags={newProject.techStack}
              onChange={(tags) => setNewProject({ ...newProject, techStack: tags })}
              placeholder="e.g. Go, Prometheus"
            />
          </div>

          <div className="flex gap-2 pt-4 border-t border-[#252A3D] mt-6">
            <Button variant="secondary" className="flex-1" onClick={() => setIsAddProjectOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" className="flex-1" onClick={handleAddProjectSubmit}>
              Register Project
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL 4: CLEAR VAULT DOUBLE CONFIRMATION MODAL */}
      <Modal
        isOpen={isClearConfirmOpen}
        onClose={() => setIsClearConfirmOpen(false)}
        title="Destroy Master Vault Indexes"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#94A3B8] leading-relaxed">
            This procedure is irreversible. It completely wipes out your central portfolio schema indexes, timelines, targets, and cache indices.
          </p>
          <p className="text-xs text-[#F59E0B] font-bold">
            Please type <span className="underline select-none">CLEAR</span> below to proceed:
          </p>
          <input
            type="text"
            value={clearInput}
            onChange={(e) => setClearInput(e.target.value)}
            className="w-full bg-[#0D0F17] border border-[#EF4444]/40 rounded-lg p-2.5 text-center text-xs text-[#EF4444] font-mono tracking-widest focus:outline-none focus:border-[#EF4444]"
            placeholder="Type CLEAR"
          />

          <div className="flex gap-2 pt-4 border-t border-[#252A3D] mt-6">
            <Button variant="secondary" className="flex-1" onClick={() => setIsClearConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleClearVaultRequest}>
              Yes, Destroy Vault
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
