import React, { useState } from 'react';
import { PlayerProfile, PlayerStats, AudioSettings } from '../types/game';
import { saveProfile, DEFAULT_AVATARS, saveAudioSettings, loadAudioSettings } from '../services/storage';
import { sound } from '../services/audio';
import {
  User,
  ShieldCheck,
  Volume2,
  VolumeX,
  Save,
  Check,
  RefreshCw,
  Sparkles,
  Award,
  Layers,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';

interface ProfileScreenProps {
  profile: PlayerProfile;
  stats: PlayerStats;
  onProfileUpdated: (updated: PlayerProfile) => void;
  onOpenAuth: () => void;
  onResetStats: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  stats,
  onProfileUpdated,
  onOpenAuth,
  onResetStats,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatar || '🔷');
  const [savedNotice, setSavedNotice] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(loadAudioSettings);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();

    const trimmed = displayName.trim() || 'ForgeArchitect';
    const updated: PlayerProfile = {
      ...profile,
      displayName: trimmed,
      avatar: selectedAvatar,
      lastActive: Date.now(),
    };

    saveProfile(updated);
    onProfileUpdated(updated);

    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
    }, 2000);
  };

  const handleToggleSound = () => {
    sound.playClick();
    const updated = {
      ...audioSettings,
      soundEnabled: !audioSettings.soundEnabled,
    };
    setAudioSettings(updated);
    saveAudioSettings(updated);
    sound.setMuted(!updated.soundEnabled);
  };

  const handleVolumeChange = (newVol: number) => {
    const updated = {
      ...audioSettings,
      volume: newVol,
    };
    setAudioSettings(updated);
    saveAudioSettings(updated);
    sound.setVolume(newVol);
  };

  return (
    <div className="relative min-h-[calc(100vh-61px)] w-full overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-slate-800 pb-5">
          <div>
            <h1 className="font-display text-3xl font-black text-white text-outline-sm flex items-center gap-2">
              <User className="h-7 w-7 text-fuchsia-400" />
              <span>PLAYER PROFILE & SETTINGS</span>
            </h1>
            <p className="font-mono text-xs text-slate-400 mt-1">
              Configure your fair-play identity and stacking parameters
            </p>
          </div>

          {/* Account status badge button */}
          <button
            data-nav="btn-profile-account-auth"
            onClick={onOpenAuth}
            className={`btn-skew border-2 px-4 py-2 font-display text-xs font-bold uppercase transition-all ${
              profile.isGuest
                ? 'border-cyan-400 bg-cyan-400 text-slate-950 shadow-hard-cyan'
                : 'border-slate-700 bg-slate-900 text-cyan-300 shadow-hard hover:border-slate-500'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              <span>{profile.isGuest ? 'Sign In With Manus' : 'Manus Account Connected'}</span>
            </div>
          </button>
        </div>

        {/* Saved Toast Notification */}
        {savedNotice && (
          <div className="border-2 border-emerald-400 bg-emerald-950/80 p-3 shadow-hard flex items-center gap-2 text-emerald-300 font-mono text-xs font-bold animate-in fade-in duration-200">
            <Check className="h-4 w-4" />
            <span>Profile successfully updated and saved!</span>
          </div>
        )}

        {/* SECTION 1: Identity & Avatar */}
        <form onSubmit={handleSave} className="panel-notched relative border-2 border-slate-800 bg-slate-900/90 p-5 sm:p-7 shadow-hard space-y-6">
          <div>
            <h2 className="font-display text-lg font-black text-white uppercase flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Display Identity</span>
            </h2>
            <p className="font-mono text-xs text-slate-400 mt-0.5">
              Used for local progress tracking and guest leaderboard submissions
            </p>
          </div>

          {/* Display Name Input */}
          <div>
            <label className="block font-mono text-xs font-bold text-slate-300 uppercase mb-2">
              Display Name
            </label>
            <input
              data-nav="input-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={22}
              placeholder="Enter player handle"
              className="w-full border-2 border-slate-700 bg-slate-950 px-3.5 py-2.5 font-display text-base font-bold text-white placeholder-slate-600 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* Avatar / Insignia Selector */}
          <div>
            <label className="block font-mono text-xs font-bold text-slate-300 uppercase mb-2">
              Architect Core Insignia
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
              {DEFAULT_AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  data-nav={`avatar-${av}`}
                  onClick={() => {
                    sound.playClick();
                    setSelectedAvatar(av);
                  }}
                  className={`flex h-12 w-12 items-center justify-center border-2 text-2xl transition-all ${
                    selectedAvatar === av
                      ? 'border-amber-400 bg-amber-500/20 shadow-hard-amber scale-105'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          {/* Save Button */}
          <div className="pt-2">
            <button
              data-nav="btn-save-profile"
              type="submit"
              className="btn-skew border-2 border-amber-400 bg-amber-400 px-6 py-2.5 font-display text-sm font-black tracking-wider text-slate-950 shadow-hard-amber hover:bg-amber-300 uppercase"
            >
              <div className="flex items-center gap-2">
                <Save className="h-4 w-4" />
                <span>Save Profile</span>
              </div>
            </button>
          </div>
        </form>

        {/* SECTION 2: Manus Account & Cross-Device Sync */}
        <div className="panel-notched border-2 border-slate-800 bg-slate-900/90 p-5 sm:p-7 shadow-hard space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-black text-white uppercase flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-cyan-400" />
                <span>Manus Account Status</span>
              </h2>
              <p className="font-mono text-xs text-slate-400 mt-0.5">
                {profile.isGuest
                  ? 'Currently operating in local Guest Mode'
                  : 'Authenticated via Manus OAuth'}
              </p>
            </div>
            <span
              className={`border px-2.5 py-1 font-mono text-xs font-bold uppercase ${
                profile.isGuest
                  ? 'border-amber-500/40 bg-amber-950/30 text-amber-300'
                  : 'border-cyan-500/50 bg-cyan-950/30 text-cyan-300'
              }`}
            >
              {profile.isGuest ? 'Guest' : 'OAuth Active'}
            </span>
          </div>

          <div className="border border-slate-800 bg-slate-950/60 p-4 font-mono text-xs text-slate-300 leading-relaxed">
            Signed-in players can carry their profile, progress, and game records across devices;
            guest mode remains available for local/offline play and does not promise cross-device
            continuity.
          </div>

          <div>
            <button
              data-nav="btn-manage-oauth"
              onClick={onOpenAuth}
              className="btn-skew border-2 border-cyan-400 bg-cyan-400 px-5 py-2 font-display text-xs font-bold text-slate-950 shadow-hard-cyan hover:bg-cyan-300 uppercase"
            >
              <div>{profile.isGuest ? 'Link Manus Account' : 'Manage Account / Switch to Guest'}</div>
            </button>
          </div>
        </div>

        {/* SECTION 3: Audio & SFX Configuration */}
        <div className="panel-notched border-2 border-slate-800 bg-slate-900/90 p-5 sm:p-7 shadow-hard space-y-5">
          <h2 className="font-display text-lg font-black text-white uppercase flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-emerald-400" />
            <span>Audio & Synthesis</span>
          </h2>

          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <div className="font-mono text-sm font-bold text-white">Synthesized Audio FX</div>
              <div className="font-mono text-xs text-slate-400">
                Chimes, slicing effects, and combo resonance
              </div>
            </div>
            <button
              data-nav="btn-profile-toggle-sound"
              onClick={handleToggleSound}
              className={`border-2 px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-all ${
                audioSettings.soundEnabled
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-800 text-slate-500'
              }`}
            >
              {audioSettings.soundEnabled ? 'Enabled' : 'Muted'}
            </button>
          </div>

          <div>
            <div className="flex justify-between font-mono text-xs text-slate-300 mb-2">
              <span>Master Volume</span>
              <span className="font-bold text-emerald-400">
                {Math.round(audioSettings.volume * 100)}%
              </span>
            </div>
            <input
              data-nav="slider-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audioSettings.volume}
              onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
        </div>

        {/* SECTION 4: Career Reset & Maintenance */}
        <div className="panel-notched border-2 border-rose-900/60 bg-slate-900/60 p-5 shadow-hard space-y-3">
          <h2 className="font-display text-base font-bold text-rose-400 uppercase flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span>Data Maintenance</span>
          </h2>
          <p className="font-mono text-xs text-slate-400">
            Reset local runs and stats history. This clears your local records on this browser.
          </p>

          {!showResetConfirm ? (
            <button
              data-nav="btn-request-reset"
              onClick={() => setShowResetConfirm(true)}
              className="border border-rose-800/80 bg-rose-950/40 px-3.5 py-1.5 font-mono text-xs font-bold text-rose-300 hover:border-rose-500 uppercase"
            >
              Reset Local Stats
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                data-nav="btn-confirm-reset"
                onClick={() => {
                  sound.playClick();
                  onResetStats();
                  setShowResetConfirm(false);
                }}
                className="border-2 border-rose-500 bg-rose-600 px-3.5 py-1.5 font-mono text-xs font-black text-white uppercase"
              >
                Confirm Reset
              </button>
              <button
                data-nav="btn-cancel-reset"
                onClick={() => setShowResetConfirm(false)}
                className="border border-slate-700 bg-slate-800 px-3.5 py-1.5 font-mono text-xs text-slate-300 uppercase"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
