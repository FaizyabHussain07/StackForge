import React from 'react';
import { ActiveTab, PlayerProfile } from '../types/game';
import { Layers, Trophy, User, Volume2, VolumeX, ShieldCheck, Sparkles } from 'lucide-react';
import { sound } from '../services/audio';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  profile: PlayerProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenAuth: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  profile,
  soundEnabled,
  onToggleSound,
  onOpenAuth,
}) => {
  const handleTabClick = (tab: ActiveTab) => {
    sound.playClick();
    onTabChange(tab);
  };

  return (
    <header className="relative z-30 w-full border-b-2 border-slate-800 bg-slate-950/90 backdrop-blur-none px-4 py-2.5">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center border-2 border-amber-400 bg-amber-500/20 font-display text-xl font-black text-amber-400 shadow-hard-amber">
            SF
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xl font-black tracking-wider text-white text-outline-sm">
                STACKFORGE
              </span>
              <span className="border border-cyan-500/40 bg-cyan-950/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-400 uppercase">
                v1.2 3D
              </span>
            </div>
            <p className="font-mono text-[10px] tracking-wide text-slate-400 uppercase">
              Fair-Play Manual Stacker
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
                ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-hard-amber'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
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
                ? 'border-cyan-400 bg-cyan-400 text-slate-950 shadow-hard-cyan'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4" />
              <span>Dashboard</span>
            </div>
          </button>

          <button
            data-nav="tab-profile"
            onClick={() => handleTabClick('profile')}
            className={`btn-skew flex items-center gap-2 border-2 px-3.5 py-1.5 font-display text-sm font-bold tracking-wider uppercase transition-all ${
              activeTab === 'profile'
                ? 'border-fuchsia-400 bg-fuchsia-400 text-slate-950 shadow-hard'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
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
            className="flex h-9 w-9 items-center justify-center border-2 border-slate-700 bg-slate-900 text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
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
                ? 'border-amber-500/40 bg-amber-950/40 text-amber-300 hover:border-amber-400'
                : 'border-cyan-500/60 bg-cyan-950/40 text-cyan-300 hover:border-cyan-400'
            }`}
          >
            <span className="text-sm">{profile.avatar || '🔷'}</span>
            <span className="max-w-[90px] truncate font-bold sm:max-w-[130px]">
              {profile.displayName}
            </span>
            {profile.isGuest ? (
              <span className="rounded bg-amber-500/30 px-1 py-0.5 text-[9px] font-bold text-amber-400 uppercase">
                Guest
              </span>
            ) : (
              <span className="flex items-center gap-0.5 rounded bg-cyan-500/30 px-1 py-0.5 text-[9px] font-bold text-cyan-300 uppercase">
                <ShieldCheck className="h-3 w-3" />
                Manus
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
