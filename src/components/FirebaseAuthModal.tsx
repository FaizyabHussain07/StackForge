import React, { useState } from 'react';
import { PlayerProfile } from '../types/game';
import { auth, googleProvider } from '../services/firebase';
import { signInWithPopup, signOut } from 'firebase/auth';
import { getOrCreateUserProfile, updateUserProfileInFirestore } from '../services/firestoreService';
import { sound } from '../services/audio';
import { saveProfile, DEFAULT_AVATARS } from '../services/storage';
import { ShieldCheck, X, Flame, CheckCircle2, ArrowRight, User, Check, AlertCircle } from 'lucide-react';

interface FirebaseAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onProfileUpdated: (updated: PlayerProfile) => void;
}

const DISPOSABLE_EMAIL_DOMAINS = [
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'mailinator.com',
  'trashmail.com',
  'temp-mail.org',
  'yopmail.com',
  'dispostable.com',
  'sharklasers.com',
  'getairmail.com',
  'fakemailgenerator.com',
  'mohmal.com',
  'burnermail.io',
  'crazymailing.com',
  'throwawaymail.com',
];

export const FirebaseAuthModal: React.FC<FirebaseAuthModalProps> = ({
  isOpen,
  onClose,
  profile,
  onProfileUpdated,
}) => {
  const [customName, setCustomName] = useState(profile.displayName);
  const [customEmail, setCustomEmail] = useState(profile.email || '');
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatar || '🔥');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successNotice, setSuccessNotice] = useState(false);

  if (!isOpen) return null;

  const validateEmail = (emailStr: string): string | null => {
    const trimmed = emailStr.trim().toLowerCase();
    if (!trimmed) return null; // Email is optional ("یا ای میل چھوڑو، صرف آپ اپنی پروفائل کے نام سے ہی سب کچھ کر سکتے ہو")

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      return 'Please enter a valid email format (e.g. name@domain.com) or leave blank.';
    }

    const domain = trimmed.split('@')[1];
    if (DISPOSABLE_EMAIL_DOMAINS.some((d) => domain.includes(d))) {
      return 'Temporary/disposable email domains are not allowed. Use a permanent email or leave blank.';
    }

    return null;
  };

  const handleCreateOrUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    setErrorMsg('');

    const trimmedName = customName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Please enter a username of at least 2 characters.');
      return;
    }

    const emailError = validateEmail(customEmail);
    if (emailError) {
      setErrorMsg(emailError);
      return;
    }

    setIsLoading(true);

    const updated: PlayerProfile = {
      ...profile,
      displayName: trimmedName,
      avatar: selectedAvatar,
      email: customEmail.trim() || undefined,
      lastActive: Date.now(),
    };

    saveProfile(updated);
    onProfileUpdated(updated);
    setSuccessNotice(true);

    try {
      await updateUserProfileInFirestore(updated);
    } catch (err) {
      console.warn('Profile saved locally; cloud sync pending:', err);
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        setSuccessNotice(false);
        onClose();
      }, 1000);
    }
  };

  const handleGoogleSignIn = async () => {
    sound.playClick();
    setIsLoading(true);
    setErrorMsg('');

    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;

      const updated = await getOrCreateUserProfile(user.uid, user.email, false);
      if (user.displayName && updated.displayName.startsWith('ForgeMaster_')) {
        updated.displayName = user.displayName;
        await updateUserProfileInFirestore(updated);
      }

      saveProfile(updated);
      onProfileUpdated(updated);
      setIsLoading(false);
      onClose();
    } catch (err: unknown) {
      console.error('Google Sign-In Error:', err);
      setIsLoading(false);
      setErrorMsg(err instanceof Error ? err.message : 'Google authentication failed. Please try again.');
    }
  };

  const handleSignOut = async () => {
    sound.playClick();
    try {
      await signOut(auth);
      onClose();
    } catch (err) {
      console.error('Sign Out Error:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4 backdrop-blur-none animate-in fade-in duration-200 overflow-y-auto">
      <div className="panel-notched-lg relative max-w-md w-full border-2 border-orange-500 bg-slate-900 p-5 sm:p-7 shadow-hard-amber my-auto">
        {/* Close Button */}
        <button
          data-nav="btn-close-auth-modal"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center border border-slate-700 bg-slate-800 text-slate-400 hover:border-orange-500 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center border-2 border-orange-500 bg-orange-600/20 text-orange-400 shadow-hard-amber">
            <Flame className="h-6 w-6 text-orange-400 fill-orange-400" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-black text-white text-outline-sm">
              ARCHITECT PROFILE & LOGIN
            </h2>
            <p className="font-mono text-xs text-orange-400 uppercase">
              Instant Account • No Verification Walls
            </p>
          </div>
        </div>

        {/* 1-Click Google Sign-In */}
        <div className="mt-5">
          <button
            data-nav="btn-google-sign-in"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="btn-skew w-full border-2 border-amber-400 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-400 py-3 font-display text-sm font-black tracking-wider text-slate-950 shadow-hard-amber hover:opacity-95 uppercase disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{isLoading ? 'Connecting...' : 'Continue with Google'}</span>
          </button>
        </div>

        {/* Divider */}
        <div className="relative my-5 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800" />
          </div>
          <span className="relative bg-slate-900 px-3 font-mono text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            OR CREATE BY USERNAME
          </span>
        </div>

        {/* Success toast */}
        {successNotice && (
          <div className="mb-4 border border-emerald-400 bg-emerald-950/80 p-2.5 font-mono text-xs text-emerald-300 font-bold flex items-center gap-2">
            <Check className="h-4 w-4" />
            <span>Profile Created & Connected to Arena!</span>
          </div>
        )}

        {/* Error notification */}
        {errorMsg && (
          <div className="mb-4 border border-rose-500 bg-rose-950/80 p-2.5 font-mono text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Instant Profile Creation Form */}
        <form onSubmit={handleCreateOrUpdateProfile} className="space-y-4">
          <div>
            <label className="block font-mono text-[11px] font-bold text-amber-300 uppercase mb-1">
              Architect Username / Handle <span className="text-orange-400">*</span>
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              maxLength={24}
              placeholder="e.g. Faizyab"
              className="w-full border-2 border-orange-950 bg-slate-950 px-3 py-2 font-display text-sm font-bold text-white placeholder-slate-600 focus:border-orange-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold text-amber-300 uppercase mb-1">
              Email Address <span className="text-slate-500 font-normal">(Optional - No temp mail)</span>
            </label>
            <input
              type="email"
              value={customEmail}
              onChange={(e) => setCustomEmail(e.target.value)}
              placeholder="Optional: name@gmail.com"
              className="w-full border-2 border-orange-950 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-600 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold text-amber-300 uppercase mb-1.5">
              Select Insignia Core
            </label>
            <div className="grid grid-cols-5 gap-2">
              {DEFAULT_AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedAvatar(av);
                  }}
                  className={`flex h-10 items-center justify-center border-2 text-xl transition-all ${
                    selectedAvatar === av
                      ? 'border-orange-500 bg-orange-600/30 shadow-hard-amber scale-105'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-orange-700/60'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-skew w-full border-2 border-orange-500 bg-slate-800 hover:bg-orange-500 hover:text-slate-950 text-orange-300 py-2.5 font-display text-xs font-bold tracking-wider uppercase transition-all shadow-hard disabled:opacity-50"
          >
            {isLoading ? 'Saving...' : 'Create & Enter Arena [Instant]'}
          </button>
        </form>

        {/* Existing account switch */}
        {!profile.isGuest && (
          <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-xs font-mono">
            <span className="text-slate-400">Connected: <strong className="text-amber-300">{profile.displayName}</strong></span>
            <button
              onClick={handleSignOut}
              className="text-rose-400 hover:underline cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
