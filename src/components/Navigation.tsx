import React from 'react';
import { ActiveTab, PlayerProfile } from '../types/game';
import { Layers, Trophy, User, Volume2, VolumeX, ShieldCheck, Flame, Radio } from 'lucide-react';
import { sound } from '../services/audio';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  profile: PlayerProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenAuth: () => void;
  isFirestoreConnected: boolean;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  profile,
  soundEnabled,
  onToggleSound,
  onOpenAuth,
  isFirestoreConnected,
}) => {
  const handleTabClick = (tab: ActiveTab) => {
    sound.playClick();
    onTabChange(tab);
  };

  return (
    <header className="relative z-30 w-full border-b-2 border-orange-950/80 bg-slate-950/95 backdrop-blur-none px-4 py-2.5">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center border-2 border-orange-500 bg-gradient-to-br from-amber-600/30 to-orange-600/40 font-display text-xl font-black text-amber-300 shadow-hard-amber">
            <Flame className="h-5 w-5 text-orange-400 fill-orange-500/80" />
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-outline-sm">
                STACKFORGE
              </span>
              {isFirestoreConnected && (
                <span className="flex items-center gap-1.5 border border-emerald-500/60 bg-emerald-950/80 px-2 py-0.5 font-mono text-[9px] font-bold text-emerald-300 uppercase shadow-hard">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block animate-ping" />
                  GLOBAL ARENA • LIVE
                </span>
              )}
            </div>
            <p className="font-mono text-[10px] tracking-wide text-orange-200/60 uppercase">
              3D Manual Forge Stacker
            </p>
          </div>
        </div>

        {/* Tab Navigation with Notched & Skewed styling */}
        <nav className="flex items-center gap-1.5 sm:gap-2">
          <button
            data-nav="tab-play"
            onClick={() => handleTabClick('play')}
            className={`btn-skew flex items-center gap-2 border-2 px-3.5 py-1.5 font-display text-sm font-bold tracking-wider uppercase transition-all ${
              activeTab === 'play'
                ? 'border-orange-500 bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-hard-amber'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-orange-500/50 hover:text-orange-200'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Layers className="h-4 w-4" />
              <span>Play</span>
            </div>
          </button>

          <button
            data-nav="tab-dashboard"
            onClick={() => handleTabClick('dashboard')}
            className={`btn-skew flex items-center gap-2 border-2 px-3.5 py-1.5 font-display text-sm font-bold tracking-wider uppercase transition-all ${
              activeTab === 'dashboard'
                ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-hard-amber'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-amber-500/50 hover:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4" />
              <span>Leaderboard</span>
            </div>
          </button>

          <button
            data-nav="tab-profile"
            onClick={() => handleTabClick('profile')}
            className={`btn-skew flex items-center gap-2 border-2 px-3.5 py-1.5 font-display text-sm font-bold tracking-wider uppercase transition-all ${
              activeTab === 'profile'
                ? 'border-rose-500 bg-rose-500 text-white shadow-hard-rose'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-rose-500/50 hover:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <User className="h-4 w-4" />
              <span>Profile</span>
            </div>
          </button>
        </nav>

        {/* Right side: Audio toggle & Account badge */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Audio toggle */}
          <button
            data-nav="sound-toggle"
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
            className="flex h-9 w-9 items-center justify-center border-2 border-slate-800 bg-slate-900 text-slate-300 transition-colors hover:border-orange-500 hover:text-white"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {/* Account status badge */}
          <button
            data-nav="account-badge"
            onClick={onOpenAuth}
            className={`flex items-center gap-2 border-2 px-2.5 py-1 text-xs font-mono transition-all ${
              profile.isGuest
                ? 'border-orange-500/40 bg-orange-950/40 text-orange-300 hover:border-orange-400 shadow-hard'
                : 'border-amber-400/80 bg-amber-950/40 text-amber-300 hover:border-amber-400 shadow-hard-amber'
            }`}
          >
            <span className="text-sm">{profile.avatar || '🔥'}</span>
            <span className="max-w-[85px] truncate font-bold sm:max-w-[120px]">
              {profile.displayName}
            </span>
            {profile.isGuest ? (
              <span className="rounded bg-orange-500/30 px-1.5 py-0.5 text-[9px] font-bold text-orange-400 uppercase">
                CADET
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded bg-amber-500/30 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 uppercase">
                <ShieldCheck className="h-3 w-3" />
                CHAMPION
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
