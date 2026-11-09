import React, { useState } from 'react';
import { PlayerProfile } from '../types/game';
import { auth, googleProvider } from '../services/firebase';
import { signInWithPopup, signOut } from 'firebase/auth';
import { getOrCreateUserProfile, updateUserProfileInFirestore } from '../services/firestoreService';
import { sound } from '../services/audio';
import { ShieldCheck, X, Flame, CheckCircle2, ArrowRight, User } from 'lucide-react';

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
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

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
              FIREBASE AUTH
            </h2>
            <p className="font-mono text-xs text-orange-400 uppercase">
              Cloud Identity & Cross-Device Sync
            </p>
          </div>
        </div>

        {/* Info Banner */}
        <div className="mt-5 border border-orange-950 bg-slate-950/70 p-3.5 text-xs font-mono text-orange-200/80 leading-relaxed">
          Authenticate with Google to preserve your tower records, lock in your spot on the live
          global leaderboard, and earn the verified architect badge.
        </div>

        {errorMsg && (
          <div className="mt-3 border border-rose-500 bg-rose-950/50 p-2.5 font-mono text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Auth status & actions */}
        {!profile.isGuest ? (
          <div className="mt-6 space-y-4">
            <div className="border border-amber-500/50 bg-amber-950/30 p-3.5 shadow-hard">
              <div className="flex items-center gap-2 text-amber-300 font-mono text-xs font-bold uppercase">
                <CheckCircle2 className="h-4 w-4 text-amber-400" />
                <span>Google Account Connected</span>
              </div>
              <div className="mt-2 font-display text-lg font-bold text-white flex items-center gap-2">
                <span>{profile.avatar}</span>
                <span>{profile.displayName}</span>
              </div>
              <div className="font-mono text-xs text-slate-400 mt-0.5">{profile.email}</div>
            </div>

            <button
              data-nav="btn-switch-to-guest"
              onClick={handleSignOut}
              className="btn-skew w-full border-2 border-slate-700 bg-slate-800 py-2.5 font-display text-xs font-bold tracking-wider text-slate-300 shadow-hard hover:border-orange-500 hover:text-orange-300 uppercase"
            >
              <div>Switch to Anonymous Guest Session</div>
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <button
              data-nav="btn-google-sign-in"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="btn-skew w-full border-2 border-orange-400 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-400 py-3 font-display text-sm font-black tracking-wider text-slate-950 shadow-hard-amber hover:opacity-95 uppercase disabled:opacity-50"
            >
              <div className="flex items-center justify-center gap-2">
                <span>{isLoading ? 'Connecting to Google...' : 'Sign in with Google'}</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </button>

            <button
              data-nav="btn-continue-guest"
              onClick={handleGuestSignIn}
              disabled={isLoading}
              className="btn-skew w-full border-2 border-slate-700 bg-slate-800 py-2.5 font-display text-xs font-bold tracking-wider text-slate-300 shadow-hard hover:border-orange-500 hover:text-orange-300 uppercase disabled:opacity-50"
            >
              <div>Continue as Anonymous Architect (Guest)</div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
