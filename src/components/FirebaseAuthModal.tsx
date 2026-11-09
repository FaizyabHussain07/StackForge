import React, { useState } from 'react';
import { PlayerProfile } from '../types/game';
import { auth, googleProvider } from '../services/firebase';
import { signInWithPopup, signOut } from 'firebase/auth';
import { getOrCreateUserProfile, updateUserProfileInFirestore } from '../services/firestoreService';
import { sound } from '../services/audio';
import { saveProfile } from '../services/storage';
import { ShieldCheck, X, Flame, CheckCircle2, ArrowRight, User, Check } from 'lucide-react';

interface FirebaseAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onProfileUpdated: (updated: PlayerProfile) => void;
}

export const FirebaseAuthModal: React.FC<FirebaseAuthModalProps> = ({
  isOpen,
  onClose,
  profile,
  onProfileUpdated,
}) => {
  const [customName, setCustomName] = useState(profile.displayName);
  const [isLoading, setIsLoading] = useState(false);
  const [nameSavedNotice, setNameSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    const trimmed = customName.trim() || 'ForgeArchitect';
    const updated: PlayerProfile = {
      ...profile,
      displayName: trimmed,
      lastActive: Date.now(),
    };

    saveProfile(updated);
    onProfileUpdated(updated);
    setNameSavedNotice(true);

    try {
      await updateUserProfileInFirestore(updated);
    } catch (err) {
      console.warn('Could not sync name to cloud immediately:', err);
    }

    setTimeout(() => setNameSavedNotice(false), 2000);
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

  const handleGuestSignIn = () => {
    sound.playClick();
    onClose();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-none animate-in fade-in duration-200">
      <div className="panel-notched-lg relative max-w-md w-full border-2 border-orange-500 bg-slate-900 p-6 sm:p-8 shadow-hard-amber">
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
            <h2 className="font-display text-2xl font-black text-white text-outline-sm">
              ARCHITECT VAULT
            </h2>
            <p className="font-mono text-xs text-orange-400 uppercase">
              Cloud Save & Global Sync
            </p>
          </div>
        </div>

        {/* Live Handle Quick Edit */}
        <form onSubmit={handleUpdateName} className="mt-5 border border-orange-950 bg-slate-950/80 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <label className="font-mono text-[11px] font-bold text-amber-300 uppercase">
              Live Architect Handle
            </label>
            {nameSavedNotice && (
              <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-400 font-bold">
                <Check className="h-3 w-3" /> Updated Live!
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              maxLength={24}
              placeholder="Your architect name"
              className="flex-1 border border-orange-950 bg-slate-900 px-3 py-1.5 font-display text-sm font-bold text-white focus:border-orange-500 focus:outline-none"
            />
            <button
              type="submit"
              className="btn-skew border border-amber-400 bg-amber-400 px-3 py-1.5 font-display text-xs font-black text-slate-950 uppercase hover:bg-amber-300 shadow-hard"
            >
              Save
            </button>
          </div>
        </form>

        {/* Info Banner */}
        <div className="mt-4 border border-orange-950/80 bg-slate-950/50 p-3 text-xs font-mono text-orange-200/80 leading-relaxed">
          Link your Google account to back up tower heights to the global cloud, unlock cross-device synchronization, and secure your Champion badge on the World Leaderboard.
        </div>

        {errorMsg && (
          <div className="mt-3 border border-rose-500 bg-rose-950/50 p-2.5 font-mono text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Auth status & actions */}
        {!profile.isGuest ? (
          <div className="mt-5 space-y-3">
            <div className="border border-amber-500/50 bg-amber-950/30 p-3 shadow-hard">
              <div className="flex items-center gap-2 text-amber-300 font-mono text-xs font-bold uppercase">
                <CheckCircle2 className="h-4 w-4 text-amber-400" />
                <span>Cloud Account Connected</span>
              </div>
              <div className="mt-1.5 font-display text-base font-bold text-white flex items-center gap-2">
                <span>{profile.avatar}</span>
                <span>{profile.displayName}</span>
              </div>
              <div className="font-mono text-xs text-slate-400">{profile.email}</div>
            </div>

            <button
              data-nav="btn-switch-to-guest"
              onClick={handleSignOut}
              className="btn-skew w-full border-2 border-slate-700 bg-slate-800 py-2.5 font-display text-xs font-bold tracking-wider text-slate-300 shadow-hard hover:border-orange-500 hover:text-orange-300 uppercase"
            >
              <div>Switch to Cadet Mode</div>
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <button
              data-nav="btn-google-sign-in"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="btn-skew w-full border-2 border-orange-400 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-400 py-3 font-display text-sm font-black tracking-wider text-slate-950 shadow-hard-amber hover:opacity-95 uppercase disabled:opacity-50"
            >
              <div className="flex items-center justify-center gap-2">
                <span>{isLoading ? 'Connecting to Cloud...' : 'Connect Google Cloud Save'}</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </button>

            <button
              data-nav="btn-continue-guest"
              onClick={handleGuestSignIn}
              disabled={isLoading}
              className="btn-skew w-full border-2 border-slate-700 bg-slate-800 py-2 font-display text-xs font-bold tracking-wider text-slate-300 shadow-hard hover:border-orange-500 hover:text-orange-300 uppercase disabled:opacity-50"
            >
              <div>Play in Cadet Mode (Local Save & Public Board)</div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
