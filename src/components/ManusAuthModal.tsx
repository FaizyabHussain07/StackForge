import React, { useState } from 'react';
import { PlayerProfile } from '../types/game';
import { loginWithManus, logoutToGuest } from '../services/oauth';
import { sound } from '../services/audio';
import { ShieldCheck, UserCheck, X, Sparkles, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

interface ManusAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PlayerProfile;
  onProfileUpdated: (updated: PlayerProfile) => void;
}

export const ManusAuthModal: React.FC<ManusAuthModalProps> = ({
  isOpen,
  onClose,
  profile,
  onProfileUpdated,
}) => {
  const [customName, setCustomName] = useState(
    profile.displayName.startsWith('ForgeRunner_') ? '' : profile.displayName
  );
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    setIsLoading(true);

    try {
      // Authenticate with Manus OAuth
      const updated = await loginWithManus(customName.trim() || undefined);
      onProfileUpdated(updated);
      setSuccessMsg('Successfully linked with Manus ID!');
      setTimeout(() => {
        setIsLoading(false);
        setSuccessMsg('');
        onClose();
      }, 700);
    } catch {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    sound.playClick();
    const updated = logoutToGuest();
    onProfileUpdated(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-none animate-in fade-in duration-200">
      <div className="panel-notched-lg relative max-w-md w-full border-2 border-cyan-400 bg-slate-900 p-6 sm:p-8 shadow-hard-cyan">
        {/* Close Button */}
        <button
          data-nav="btn-close-auth-modal"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center border border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-500 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center border-2 border-cyan-400 bg-cyan-500/10 text-cyan-400 shadow-hard-cyan">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-black text-white text-outline-sm">
              MANUS OAUTH
            </h2>
            <p className="font-mono text-xs text-cyan-400 uppercase">
              Cross-Device Account Sync
            </p>
          </div>
        </div>

        {/* Explanatory scope notice */}
        <div className="mt-5 border border-slate-800 bg-slate-950/60 p-3.5 text-xs font-mono text-slate-300 leading-relaxed">
          <div className="flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>
              Signed-in players carry their profile, best scores, accuracy stats, and game
              records across devices. Guest mode remains available for local/offline play.
            </span>
          </div>
        </div>

        {/* Content depending on login state */}
        {!profile.isGuest ? (
          <div className="mt-6 space-y-4">
            <div className="border border-emerald-500/40 bg-emerald-950/20 p-3.5">
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold uppercase">
                <CheckCircle2 className="h-4 w-4" />
                <span>Currently Signed In</span>
              </div>
              <div className="mt-2 font-display text-lg font-bold text-white">
                {profile.displayName}
              </div>
              <div className="font-mono text-xs text-slate-400">{profile.email}</div>
            </div>

            <button
              data-nav="btn-switch-to-guest"
              onClick={handleLogout}
              className="btn-skew w-full border-2 border-slate-700 bg-slate-800 py-2.5 font-display text-xs font-bold tracking-wider text-slate-300 shadow-hard hover:border-rose-500 hover:text-rose-400 uppercase"
            >
              <div>Switch to Local Guest Mode</div>
            </button>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block font-mono text-xs font-bold text-slate-300 uppercase mb-1.5">
                Manus Display Name
              </label>
              <input
                data-nav="input-manus-name"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. ApexBuilder"
                maxLength={20}
                className="w-full border-2 border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {successMsg && (
              <div className="border border-emerald-500 bg-emerald-950/40 p-2 font-mono text-xs text-emerald-300 text-center">
                {successMsg}
              </div>
            )}

            <button
              data-nav="btn-submit-manus-oauth"
              type="submit"
              disabled={isLoading}
              className="btn-skew w-full border-2 border-cyan-400 bg-cyan-400 py-3 font-display text-sm font-bold tracking-wider text-slate-950 shadow-hard-cyan hover:bg-cyan-300 uppercase disabled:opacity-50"
            >
              <div className="flex items-center justify-center gap-2">
                <span>{isLoading ? 'Connecting...' : 'Authorize with Manus OAuth'}</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </button>

            <button
              data-nav="btn-stay-guest"
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              className="w-full text-center font-mono text-xs text-slate-400 hover:text-slate-200 uppercase"
            >
              Continue in Guest Mode (Local Storage Only)
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
