import React, { useState, useEffect } from 'react';
import { useAppStore, View } from './store/useAppStore';
import { Onboarding } from './views/Onboarding';
import { Dashboard } from './views/Dashboard';
import { Builder } from './views/Builder';
import { Outputs } from './views/Outputs';
import Auth from './views/Auth';
import { auth, getUserVault, saveUserVault, signOut } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ToastContainer } from './components/ui/Toast';
import { Modal } from './components/ui/Modal';
import { Button } from './components/ui/Button';
import { useToastStore } from './store/useToastStore';
import {
  Sparkles,
  LayoutDashboard,
  Zap,
  FileDown,
  Trash2,
  Lock,
  LogOut,
  ChevronRight,
  Menu,
  X,
  CloudLightning,
} from 'lucide-react';

export default function App() {
  const { 
    activeView, 
    setActiveView, 
    vault, 
    vaultComplete, 
    clearVault, 
    tailoredResume,
    user,
    authLoading,
    setAuthUser,
    setAuthLoading,
    setVault
  } = useAppStore();
  const { showToast } = useToastStore();

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Monitor Firebase Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const profile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
        };
        setAuthUser(profile);
        
        // Load user vault from Firestore
        const cloudData = await getUserVault(firebaseUser.uid);
        if (cloudData && cloudData.vault) {
          setVault(cloudData.vault);
        } else if (useAppStore.getState().vault && useAppStore.getState().vaultComplete) {
          // Sync local vault to cloud if no cloud copy exists yet
          await saveUserVault(firebaseUser.uid, useAppStore.getState().vault);
        }
        setAuthLoading(false);
      } else {
        setAuthUser(null);
        clearVault();
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [setAuthUser, setAuthLoading, setVault, clearVault]);

  // Sync state mutations to Firestore
  useEffect(() => {
    if (user && vaultComplete && vault) {
      saveUserVault(user.uid, vault);
    }
  }, [user, vault, vaultComplete]);

  // Get initials for avatar
  const getInitials = () => {
    if (!vault?.personal?.fullName) return 'U';
    return vault.personal.fullName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleDeleteVault = async () => {
    if (confirmText === 'DELETE') {
      clearVault();
      if (user) {
        await saveUserVault(user.uid, null);
      }
      setIsDeleteOpen(false);
      setConfirmText('');
      showToast('Master portfolio vault wiped successfully', 'error');
    } else {
      showToast('Type DELETE exactly to confirm.', 'info');
    }
  };

  // Routing Handler
  const renderView = () => {
    if (!vault || !vaultComplete) {
      return <Onboarding />;
    }

    switch (activeView) {
      case 'onboarding':
        return <Onboarding />;
      case 'dashboard':
        return <Dashboard />;
      case 'builder':
        return <Builder />;
      case 'outputs':
        return <Outputs />;
      default:
        return <Dashboard />;
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen w-screen flex flex-col items-center justify-center bg-[#090A0F] text-white font-sans relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[60%] bg-[#6366F1]/5 rounded-full blur-[140px] pointer-events-none" />
        <div className="flex flex-col items-center gap-4 z-10">
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-full border-2 border-[#6366F1]/20 border-t-2 border-t-[#6366F1] animate-spin" />
            <Sparkles className="absolute w-6 h-6 text-[#818CF8] animate-pulse" />
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-sm font-black uppercase tracking-widest text-white">ResumeEngine</span>
            <span className="text-[10px] text-[#94A3B8] font-bold uppercase tracking-wider">Synchronizing Cloud Matrix...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Auth />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-screen w-screen bg-[#0D0F17] text-[#F1F5F9] font-sans overflow-hidden">
      
      {/* Mobile Top Header Bar */}
      <div className="flex md:hidden h-14 border-b border-[#252A3D] bg-[#0D0F17] items-center px-4 justify-between w-full shrink-0 select-none">
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="p-1.5 text-[#94A3B8] hover:text-white hover:bg-[#141720] rounded-lg transition-colors"
          title="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#6366F1]" />
          <span className="text-xs font-black tracking-tight text-white uppercase">ResumeEngine</span>
        </div>
        {vaultComplete && vault ? (
          <div className="w-7 h-7 rounded-lg bg-[#6366F1]/20 border border-[#6366F1]/40 flex items-center justify-center font-bold text-[#818CF8] text-[10px]">
            {getInitials()}
          </div>
        ) : (
          <div className="w-7 h-7" />
        )}
      </div>

      {/* Persistent Left Sidebar Controls - Desktop */}
      <div className="hidden md:flex w-60 border-r border-[#252A3D] bg-[#0D0F17] flex-col justify-between shrink-0 select-none">
        
        {/* Top Branding Section */}
        <div>
          <div className="p-6 border-b border-[#252A3D] flex items-center gap-3">
            <div className="w-8 h-8 bg-[#6366F1]/10 rounded-xl border border-[#6366F1]/40 flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5 text-[#6366F1]" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-black tracking-tight text-white">ResumeEngine</span>
              <span className="text-[9px] text-[#818CF8] font-bold uppercase tracking-wider leading-none mt-0.5">
                Talent-Sync Core
              </span>
            </div>
          </div>

          {/* Navigation links - active only when vaultComplete */}
          <div className="p-4 space-y-1.5">
            {vaultComplete ? (
              <>
                {[
                  { id: 'dashboard', label: 'Master Vault', icon: LayoutDashboard },
                  { id: 'builder', label: 'Resume Builder', icon: Zap },
                  { id: 'outputs', label: 'Tailored Outputs', icon: FileDown },
                ].map((item) => {
                  const isActive = activeView === item.id;
                  const Icon = item.icon;
                  const hasBadge = item.id === 'outputs' && tailoredResume !== null;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveView(item.id as View)}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 text-xs font-semibold rounded-xl text-left transition-all relative ${
                        isActive
                          ? 'bg-[#6366F1]/10 text-[#818CF8] border-l-2 border-[#6366F1] pl-3'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#141720] border-l-2 border-transparent pl-3.5'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                      {hasBadge && (
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 w-2 h-2 bg-[#10B981] rounded-full animate-pulse" />
                      )}
                    </button>
                  );
                })}
              </>
            ) : (
              <div className="p-3 bg-[#141720] border border-[#252A3D] rounded-xl flex flex-col gap-2">
                <span className="text-[10px] font-bold text-[#F59E0B] uppercase tracking-wider">
                  Initial Setup Needed
                </span>
                <p className="text-[10px] text-[#94A3B8] leading-relaxed">
                  Upload your CV profile to unlock dashboard workspace metrics.
                </p>
                <div className="flex items-center gap-1.5 text-[10px] text-[#6366F1] font-bold">
                  Set up your vault <ChevronRight className="w-3.5 h-3.5 animate-bounce-horizontal" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Profile / Sync panel */}
        <div className="p-4 border-t border-[#252A3D] bg-[#141720]/10 space-y-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#6366F1]/20 border border-[#6366F1]/40 flex items-center justify-center font-bold text-[#818CF8] text-xs shrink-0">
              {vaultComplete && vault ? getInitials() : (user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'U')}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-bold text-white truncate">
                {vaultComplete && vault ? vault.personal.fullName : (user?.displayName || 'Active Member')}
              </span>
              <span className="text-[9px] text-[#94A3B8] truncate leading-none mt-0.5">
                {user?.email}
              </span>
            </div>
          </div>

          <div className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/15 rounded-lg flex items-center justify-center gap-1.5 select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest leading-none">Cloud Synced Engine</span>
          </div>
          
          <div className="flex gap-1">
            {vaultComplete && vault && (
              <button
                onClick={() => setIsDeleteOpen(true)}
                className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 text-[9px] font-bold text-[#94A3B8] hover:text-[#EF4444] rounded-lg hover:bg-red-500/5 border border-[#252A3D] hover:border-red-500/10 transition-all text-left"
                title="Wipe Local Master Vault"
              >
                <Trash2 className="w-3 h-3 shrink-0" />
                <span>Wipe</span>
              </button>
            )}
            <button
              onClick={() => signOut(auth)}
              className="flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 text-[9px] font-bold text-[#94A3B8] hover:text-[#EF4444] rounded-lg hover:bg-red-500/5 border border-[#252A3D] hover:border-[#EF4444]/15 transition-all"
            >
              <LogOut className="w-3 h-3 shrink-0 text-[#EF4444]" />
              <span className="text-[#EF4444]">Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Sliding Sidebar Menu Drawer Overlay */}
      {isMobileMenuOpen && (
        <>
          <div
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/60 z-50 md:hidden animate-in fade-in duration-200"
          />
          <div className="fixed top-0 left-0 bottom-0 w-64 bg-[#0D0F17] border-r border-[#252A3D] z-50 md:hidden flex flex-col justify-between p-4 animate-in slide-in-from-left duration-200">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#252A3D] mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 bg-[#6366F1]/10 rounded-lg border border-[#6366F1]/40 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-[#6366F1]" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-black tracking-tight text-white">ResumeEngine</span>
                    <span className="text-[8px] text-[#818CF8] font-bold uppercase tracking-wider leading-none mt-0.5">
                      Talent-Sync Core
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 text-[#94A3B8] hover:text-[#EF4444] rounded hover:bg-[#141720]"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              <div className="space-y-1">
                {vaultComplete ? (
                  <>
                    {[
                      { id: 'dashboard', label: 'Master Vault', icon: LayoutDashboard },
                      { id: 'builder', label: 'Resume Builder', icon: Zap },
                      { id: 'outputs', label: 'Tailored Outputs', icon: FileDown },
                    ].map((item) => {
                      const isActive = activeView === item.id;
                      const Icon = item.icon;
                      const hasBadge = item.id === 'outputs' && tailoredResume !== null;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveView(item.id as View);
                            setIsMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-xl text-left transition-all relative ${
                            isActive
                              ? 'bg-[#6366F1]/10 text-[#818CF8] border-l-2 border-[#6366F1] pl-2.5'
                              : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#141720] border-l-2 border-transparent pl-3'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                          {hasBadge && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 bg-[#10B981] rounded-full animate-pulse" />
                          )}
                        </button>
                      );
                    })}
                  </>
                ) : (
                  <div className="p-3 bg-[#141720] border border-[#252A3D] rounded-xl flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-[#F59E0B] uppercase tracking-wider">
                      Initial Setup Needed
                    </span>
                    <p className="text-[9px] text-[#94A3B8] leading-relaxed">
                      Upload your CV profile to unlock dashboard workspace metrics.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-[#252A3D] space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#6366F1]/20 border border-[#6366F1]/40 flex items-center justify-center font-bold text-[#818CF8] text-[10px]">
                  {vaultComplete && vault ? getInitials() : (user?.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'U')}
                </div>
                <div className="flex flex-col overflow-hidden text-left">
                  <span className="text-[11px] font-bold text-white truncate">
                    {vaultComplete && vault ? vault.personal.fullName : (user?.displayName || 'Active Member')}
                  </span>
                  <span className="text-[8px] text-[#94A3B8] truncate leading-none">
                    {user?.email}
                  </span>
                </div>
              </div>

              <div className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/15 rounded-lg flex items-center justify-center gap-1.5 select-none">
                <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[7.5px] font-black text-emerald-400 uppercase tracking-widest leading-none">Cloud Synced Engine</span>
              </div>
              
              <div className="flex gap-1.5">
                {vaultComplete && vault && (
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsDeleteOpen(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 text-[10px] font-bold text-[#94A3B8] hover:text-[#EF4444] rounded-lg hover:bg-red-500/5 border border-[#252A3D] hover:border-red-500/10 transition-all text-left"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Wipe Vault</span>
                  </button>
                )}
                <button
                  onClick={() => signOut(auth)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-[10px] font-bold text-[#94A3B8] hover:text-[#EF4444] rounded-lg hover:bg-red-500/5 border border-[#252A3D] hover:border-[#EF4444]/15 transition-all text-left"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0 text-[#EF4444]" />
                  <span className="text-[#EF4444]">Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Main panel routing render */}
      <div className="flex-1 flex flex-col overflow-hidden bg-[#0D0F17]">
        {renderView()}
      </div>

      {/* Toast Notification Mount */}
      <ToastContainer />

      {/* Side-menu quick double confirmation delete modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Wipe Local Portfolio Index"
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#94A3B8] leading-relaxed">
            This will permanently destroy your Master Vault from local storage. All achievements, skills, meta profiles, and targets will be wiped.
          </p>
          <p className="text-[#F59E0B] font-bold">
            Please type <span className="underline select-none">DELETE</span> to confirm:
          </p>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full bg-[#0D0F17] border border-red-500/30 rounded-lg p-2.5 text-center text-[#EF4444] font-mono tracking-widest focus:outline-none focus:border-red-500"
            placeholder="Type DELETE"
          />
          <div className="flex gap-2 pt-4 border-t border-[#252A3D] mt-6">
            <Button variant="secondary" className="flex-1" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" className="flex-1" onClick={handleDeleteVault}>
              Yes, Wipe Vault
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
