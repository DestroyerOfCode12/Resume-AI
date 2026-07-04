import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MasterVault, JobAnalysis, TailoredResume } from '../types/vault';

export type View = 'onboarding' | 'dashboard' | 'builder' | 'outputs';
export type ATSPersona = 'legacy' | 'modern' | 'universal';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface CheatSheet {
  probable_questions: string[];
  best_stories: { question_type: string; project_or_role: string; talking_points: string[] }[];
  company_intel_signals: string[];
}

interface AppStore {
  activeView: View;
  setActiveView: (view: View) => void;

  user: AuthUser | null;
  authLoading: boolean;
  setAuthUser: (user: AuthUser | null) => void;
  setAuthLoading: (val: boolean) => void;

  vault: MasterVault | null;
  vaultComplete: boolean;
  setVault: (vault: MasterVault) => void;
  updateVaultSection: (section: keyof MasterVault, data: any) => void;
  clearVault: () => void;

  jobDescription: string;
  jobUrl: string;
  jobAnalysis: JobAnalysis | null;
  atsPersona: ATSPersona;
  setJobDescription: (desc: string) => void;
  setJobUrl: (url: string) => void;
  setJobAnalysis: (analysis: JobAnalysis) => void;
  setAtsPersona: (persona: ATSPersona) => void;

  tailoredResume: TailoredResume | null;
  coverLetter: string | null;
  cheatSheet: CheatSheet | null;
  setTailoredResume: (resume: TailoredResume) => void;
  setCoverLetter: (letter: string) => void;
  setCheatSheet: (sheet: CheatSheet) => void;

  isGenerating: boolean;
  generatingStep: string;
  setIsGenerating: (val: boolean) => void;
  setGeneratingStep: (step: string) => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      activeView: 'onboarding',
      setActiveView: (view) => set({ activeView: view }),

      user: null,
      authLoading: true,
      setAuthUser: (user) => set({ user }),
      setAuthLoading: (val) => set({ authLoading: val }),

      vault: null,
      vaultComplete: false,
      setVault: (vault) => set({ vault, vaultComplete: true }),
      updateVaultSection: (section, data) =>
        set((state) => ({
          vault: state.vault ? { ...state.vault, [section]: data } : state.vault,
        })),
      clearVault: () => set({ vault: null, vaultComplete: false, activeView: 'onboarding' }),

      jobDescription: '',
      jobUrl: '',
      jobAnalysis: null,
      atsPersona: 'universal',
      setJobDescription: (desc) => set({ jobDescription: desc }),
      setJobUrl: (url) => set({ jobUrl: url }),
      setJobAnalysis: (analysis) => set({ jobAnalysis: analysis }),
      setAtsPersona: (persona) => set({ atsPersona: persona }),

      tailoredResume: null,
      coverLetter: null,
      cheatSheet: null,
      setTailoredResume: (resume) => set({ tailoredResume: resume }),
      setCoverLetter: (letter) => set({ coverLetter: letter }),
      setCheatSheet: (sheet) => set({ cheatSheet: sheet }),

      isGenerating: false,
      generatingStep: '',
      setIsGenerating: (val) => set({ isGenerating: val }),
      setGeneratingStep: (step) => set({ generatingStep: step }),
    }),
    {
      name: 'resume-engine-vault',
      partialize: (state) => ({
        vault: state.vault,
        vaultComplete: state.vaultComplete,
      }),
    }
  )
);
