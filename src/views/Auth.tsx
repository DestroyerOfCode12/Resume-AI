import React, { useState } from 'react';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile,
  sendPasswordResetEmail 
} from '../lib/firebase';
import { useToastStore } from '../store/useToastStore';
import { Sparkles, Mail, Lock, User, ArrowRight, HelpCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

type AuthMode = 'login' | 'register' | 'forgot';

export default function Auth() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToastStore();

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Please fill in all fields', 'info');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
        showToast('Successfully signed in!', 'success');
      } else if (mode === 'register') {
        if (!fullName.trim()) {
          showToast('Please enter your full name', 'info');
          setLoading(false);
          return;
        }
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, {
          displayName: fullName,
        });
        showToast('Account created successfully!', 'success');
      }
    } catch (error: any) {
      console.error('Email authentication error', error);
      let errorMsg = 'Authentication failed. Please verify your credentials.';
      if (error.code === 'auth/wrong-password') {
        errorMsg = 'Incorrect password. Please try again.';
      } else if (error.code === 'auth/user-not-found') {
        errorMsg = 'No user account found with this email.';
      } else if (error.code === 'auth/email-already-in-use') {
        errorMsg = 'This email is already registered. Please login instead.';
      } else if (error.code === 'auth/weak-password') {
        errorMsg = 'Password is too weak. Please use at least 6 characters.';
      } else if (error.code === 'auth/invalid-email') {
        errorMsg = 'Please enter a valid email address.';
      }
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Successfully signed in with Google!', 'success');
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      let errorMsg = 'Google authentication was interrupted or blocked.';
      if (error.code === 'auth/popup-blocked') {
        errorMsg = 'Sign-in popup was blocked by your browser. Please check your settings.';
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        errorMsg = 'An account already exists with the same email using a different login method.';
      }
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      showToast('Please enter your email address first', 'info');
      return;
    }

    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      showToast('Password reset email sent! Check your inbox.', 'success');
      setMode('login');
    } catch (error: any) {
      console.error('Password reset error', error);
      showToast(error.message || 'Error sending password reset email.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#090A0F] px-4 py-12 relative overflow-hidden font-sans">
      {/* Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#6366F1]/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#818CF8]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md z-10">
        {/* Branding Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#6366F1]/10 border border-[#6366F1]/30 mb-4 animate-pulse">
            <Sparkles className="w-4 h-4 text-[#818CF8]" />
            <span className="text-[10px] font-black uppercase tracking-widest text-[#818CF8]">
              Next-Gen CV Core
            </span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white uppercase sm:text-4xl">
            ResumeEngine
          </h1>
          <p className="text-xs text-[#94A3B8] mt-2 max-w-xs mx-auto leading-relaxed">
            Unleash your tailored profile metrics & ATS-proof cover letters in seconds.
          </p>
        </div>

        {/* Auth Box */}
        <div className="bg-[#0D0F17] border border-[#252A3D] rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8">
          {mode !== 'forgot' && (
            <div className="flex border-b border-[#252A3D] pb-1 mb-6">
              <button
                onClick={() => { setMode('login'); setPassword(''); }}
                className={`flex-1 pb-3 text-center text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                  mode === 'login'
                    ? 'border-[#6366F1] text-white'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setMode('register'); setPassword(''); }}
                className={`flex-1 pb-3 text-center text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                  mode === 'register'
                    ? 'border-[#6366F1] text-white'
                    : 'border-transparent text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {mode === 'forgot' && (
            <div className="mb-6">
              <h2 className="text-md font-bold text-white uppercase tracking-tight">
                Reset Password
              </h2>
              <p className="text-[11px] text-[#94A3B8] mt-1 leading-relaxed">
                Provide your email address and we'll send a message to reset your password.
              </p>
            </div>
          )}

          {/* Core Fields Form */}
          <form onSubmit={mode === 'forgot' ? handleForgotPassword : handleEmailAuth} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="E.g., Jacob Mkhwanazi"
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#141720] border border-[#252A3D] rounded-xl text-white placeholder-[#475569] focus:outline-none focus:border-[#6366F1] transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#141720] border border-[#252A3D] rounded-xl text-white placeholder-[#475569] focus:outline-none focus:border-[#6366F1] transition-colors"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-[10px] text-[#818CF8] hover:underline font-semibold"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#141720] border border-[#252A3D] rounded-xl text-white placeholder-[#475569] focus:outline-none focus:border-[#6366F1] transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 bg-[#6366F1] hover:bg-[#4F46E5] disabled:bg-[#6366F1]/50 text-white font-bold text-xs uppercase tracking-wider rounded-xl cursor-pointer hover:shadow-lg hover:shadow-[#6366F1]/10 transition-all active:scale-[0.98]"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : mode === 'login' ? (
                <>
                  Sign In to Engine <ArrowRight className="w-4 h-4" />
                </>
              ) : mode === 'register' ? (
                <>
                  Initialize Core <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Send Reset Link <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Forgot Back Toggle */}
          {mode === 'forgot' && (
            <button
              type="button"
              disabled={loading}
              onClick={() => setMode('login')}
              className="mt-4 w-full text-center text-xs font-bold text-[#94A3B8] hover:text-white transition-colors"
            >
              Back to Sign In
            </button>
          )}

          {/* Social Divider */}
          {mode !== 'forgot' && (
            <>
              <div className="relative flex py-4 items-center">
                <div className="flex-grow border-t border-[#252A3D]"></div>
                <span className="flex-shrink mx-3 text-[10px] font-bold text-[#475569] uppercase tracking-widest">
                  OR CONTINUE WITH
                </span>
                <div className="flex-grow border-t border-[#252A3D]"></div>
              </div>

              {/* Google Sign In Button */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 py-3 bg-[#141720] hover:bg-[#1A1E2A] border border-[#252A3D] hover:border-[#6366F1]/30 rounded-xl font-bold text-xs text-[#E2E8F0] tracking-wide cursor-pointer transition-all active:scale-[0.98] group"
              >
                {/* Custom SVG logo for Google brand */}
                <svg className="w-4 h-4 text-white shrink-0 group-hover:scale-105 transition-transform" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                <span>Google Account</span>
              </button>
            </>
          )}
        </div>

        {/* Browser IFrame Info Tooltip Banner */}
        <div className="mt-6 p-4 bg-[#141720]/80 border border-[#252A3D] rounded-xl flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-[#818CF8] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-white uppercase tracking-wider block">
              IFrame Environment Note
            </span>
            <p className="text-[9px] text-[#94A3B8] leading-relaxed">
              Google popups may be blocked inside sandbox preview frames. If Google Sign-In fails or doesn't open, 
              please sign up with an <strong>Email and Password</strong> above, or click the <strong className="text-white">"Open in a new tab"</strong> button in the top right to complete Google Sign-In.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
