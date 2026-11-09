import React, { useState } from 'react';
import { PlayerProfile, PlayerStats, AudioSettings } from '../types/game';
import { DEFAULT_AVATARS, saveAudioSettings, loadAudioSettings, saveProfile } from '../services/storage';
import { updateUserProfileInFirestore } from '../services/firestoreService';
import { sound } from '../services/audio';
import {
  User,
  ShieldCheck,
  Volume2,
  Save,
  Check,
  Sparkles,
  Flame,
  CloudCheck,
  AlertTriangle,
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
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatar || '🔥');
  const [savedNotice, setSavedNotice] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(loadAudioSettings);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    setIsSaving(true);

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

    try {
      await updateUserProfileInFirestore(updated);
    } catch (err) {
      console.warn('Could not update profile in cloud immediately:', err);
    } finally {
      setIsSaving(false);
      setTimeout(() => {
        setSavedNotice(false);
      }, 2500);
    }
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

  const handleToggleMusic = () => {
    sound.playClick();
    const updated = {
      ...audioSettings,
      musicEnabled: !audioSettings.musicEnabled,
    };
    setAudioSettings(updated);
    saveAudioSettings(updated);
    sound.setMusicEnabled(updated.musicEnabled);
  };

  const handleMusicVolumeChange = (newVol: number) => {
    const updated = {
      ...audioSettings,
      musicVolume: newVol,
    };
    setAudioSettings(updated);
    saveAudioSettings(updated);
    sound.setMusicVolume(newVol);
  };

  const handleSfxVolumeChange = (newVol: number) => {
    const updated = {
      ...audioSettings,
      sfxVolume: newVol,
    };
    setAudioSettings(updated);
    saveAudioSettings(updated);
    sound.setSfxVolume(newVol);
  };

  const handleVolumeChange = (newVol: number) => {
    const updated = {
      ...audioSettings,
      volume: newVol,
      sfxVolume: newVol,
      musicVolume: newVol,
    };
    setAudioSettings(updated);
    saveAudioSettings(updated);
    sound.setVolume(newVol);
  };

  return (
    <div className="relative min-h-[calc(100vh-61px)] w-full overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-orange-950/80 pb-5">
          <div>
            <h1 className="font-display text-3xl font-black text-white text-outline-sm flex items-center gap-2">
              <User className="h-7 w-7 text-orange-400" />
              <span>ARCHITECT PROFILE & SETTINGS</span>
            </h1>
            <p className="font-mono text-xs text-orange-200/60 mt-1">
              Configure your architect persona, arena audio resonance, and global leaderboard presence
            </p>
          </div>

          {/* Account status badge button */}
          <button
            data-nav="btn-profile-account-auth"
            onClick={onOpenAuth}
            className={`btn-skew border-2 px-4 py-2 font-display text-xs font-bold uppercase transition-all ${
              profile.isGuest
                ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-hard-amber'
                : 'border-orange-500/60 bg-slate-900 text-amber-300 shadow-hard hover:border-amber-400'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" />
              <span>{profile.isGuest ? 'Connect Cloud Save' : 'Cloud Account Active'}</span>
            </div>
          </button>
        </div>

        {/* Saved Toast Notification */}
        {savedNotice && (
          <div className="border-2 border-emerald-400 bg-emerald-950/90 p-3.5 shadow-hard flex items-center gap-2 text-emerald-300 font-mono text-xs font-bold animate-in fade-in duration-200">
            <Check className="h-4 w-4" />
            <span>Profile and Global Leaderboard rank updated live!</span>
          </div>
        )}

        {/* SECTION 1: Identity & Avatar */}
        <form
          onSubmit={handleSave}
          className="panel-notched relative border-2 border-orange-950 bg-slate-900/90 p-5 sm:p-7 shadow-hard space-y-6"
        >
          <div>
            <h2 className="font-display text-lg font-black text-white uppercase flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-400" />
              <span>Forge Identity & Leaderboard Name</span>
            </h2>
            <p className="font-mono text-xs text-slate-400 mt-0.5">
              This name and insignia appear on the real-time Firebase leaderboard for all players to see
            </p>
          </div>

          {/* Display Name Input */}
          <div>
            <label className="block font-mono text-xs font-bold text-orange-300 uppercase mb-2">
              Architect Handle
            </label>
            <input
              data-nav="input-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={28}
              placeholder="Enter player handle"
              className="w-full border-2 border-orange-950 bg-slate-950 px-3.5 py-2.5 font-display text-base font-bold text-white placeholder-slate-600 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Avatar / Insignia Selector */}
          <div>
            <label className="block font-mono text-xs font-bold text-orange-300 uppercase mb-2">
              Architect Core Insignia
            </label>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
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
                      ? 'border-orange-500 bg-orange-600/30 shadow-hard-amber scale-105'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-orange-700/60'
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
              disabled={isSaving}
              className="btn-skew border-2 border-orange-400 bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-2.5 font-display text-sm font-black tracking-wider text-slate-950 shadow-hard-amber hover:opacity-95 uppercase disabled:opacity-50"
            >
              <div className="flex items-center gap-2">
                <Save className="h-4 w-4" />
                <span>{isSaving ? 'Syncing to Firestore...' : 'Save Profile & Update Board'}</span>
              </div>
            </button>
          </div>
        </form>

        {/* SECTION 2: Cloud Profile & Record Security */}
        <div className="panel-notched border-2 border-orange-950 bg-slate-900/90 p-5 sm:p-7 shadow-hard space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-black text-white uppercase flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-400" />
                <span>ARCHITECT VAULT & CLOUD SAVE</span>
              </h2>
              <p className="font-mono text-xs text-slate-400 mt-0.5">
                {profile.isGuest
                  ? 'Active in Cadet Mode (Local save & real-time global leaderboard)'
                  : `Authenticated as ${profile.email || 'Cloud User'}`}
              </p>
            </div>
            <span
              className={`border px-2.5 py-1 font-mono text-xs font-bold uppercase ${
                profile.isGuest
                  ? 'border-orange-500/40 bg-orange-950/30 text-orange-300'
                  : 'border-amber-400/60 bg-amber-950/30 text-amber-300'
              }`}
            >
              {profile.isGuest ? 'CADET' : 'VERIFIED CHAMPION'}
            </span>
          </div>

          <div className="border border-orange-950 bg-slate-950/70 p-4 font-mono text-xs text-orange-200/80 leading-relaxed">
            Your records, highest floors, and leaderboard accomplishments are tracked in real-time. Link your Google account to back up your achievements across any device and earn the verified champion insignia.
          </div>

          <div>
            <button
              data-nav="btn-manage-oauth"
              onClick={onOpenAuth}
              className="btn-skew border-2 border-amber-400 bg-amber-400 px-5 py-2 font-display text-xs font-bold text-slate-950 shadow-hard-amber hover:bg-amber-300 uppercase"
            >
              <div>{profile.isGuest ? 'Connect Google Cloud Save' : 'Manage Account / Switch Mode'}</div>
            </button>
          </div>
        </div>

        {/* SECTION 3: Audio Synthesizer & Arcade Mixer */}
        <div className="panel-notched border-2 border-orange-950 bg-slate-900/90 p-5 sm:p-7 shadow-hard space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="font-display text-lg font-black text-white uppercase flex items-center gap-2">
                <Volume2 className="h-5 w-5 text-amber-400" />
                <span>ARCADE SOUND & MUSIC MIXER</span>
              </h2>
              <p className="font-mono text-xs text-slate-400 mt-0.5">
                126 BPM electronic sequencer BGM and procedural Web Audio SFX
              </p>
            </div>

            <button
              data-nav="btn-profile-master-mute"
              onClick={handleToggleSound}
              className={`border-2 px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-all ${
                audioSettings.soundEnabled
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-slate-700 bg-slate-800 text-slate-500'
              }`}
            >
              {audioSettings.soundEnabled ? 'Master: ON' : 'Master: MUTED'}
            </button>
          </div>

          {/* 1. Background Arcade Music */}
          <div className="space-y-2 border border-slate-800/80 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-amber-300 uppercase">
                  Background Arcade Music (126 BPM)
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  Driving synth bassline, electro claps, and chord stabs
                </div>
              </div>
              <button
                data-nav="btn-toggle-music"
                onClick={handleToggleMusic}
                className={`border px-2.5 py-1 font-mono text-[11px] font-bold uppercase transition-all ${
                  audioSettings.musicEnabled
                    ? 'border-emerald-500 bg-emerald-950/60 text-emerald-300'
                    : 'border-slate-700 bg-slate-800 text-slate-500'
                }`}
              >
                {audioSettings.musicEnabled ? 'Playing' : 'Disabled'}
              </button>
            </div>
            <div className="pt-2">
              <div className="flex justify-between font-mono text-[10px] text-slate-400 mb-1">
                <span>Music Volume</span>
                <span className="font-bold text-amber-300">
                  {Math.round((audioSettings.musicVolume ?? 0.75) * 100)}%
                </span>
              </div>
              <input
                data-nav="slider-music-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audioSettings.musicVolume ?? 0.75}
                onChange={(e) => handleMusicVolumeChange(parseFloat(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>

          {/* 2. Procedural Sound Effects (SFX) */}
          <div className="space-y-2 border border-slate-800/80 bg-slate-950/60 p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-xs font-bold text-orange-300 uppercase">
                  Procedural Sound Effects (SFX)
                </div>
                <div className="font-mono text-[11px] text-slate-400">
                  Perfect bell chimes, blade slices, combo surges, crash & theme SFX
                </div>
              </div>
              <button
                data-nav="btn-toggle-sfx"
                onClick={() => {
                  sound.playClick();
                  const nextSfx = !(audioSettings.sfxVolume > 0);
                  handleSfxVolumeChange(nextSfx ? 0.85 : 0);
                }}
                className={`border px-2.5 py-1 font-mono text-[11px] font-bold uppercase transition-all ${
                  (audioSettings.sfxVolume ?? 0.85) > 0
                    ? 'border-orange-500 bg-orange-950/60 text-orange-300'
                    : 'border-slate-700 bg-slate-800 text-slate-500'
                }`}
              >
                {(audioSettings.sfxVolume ?? 0.85) > 0 ? 'Active' : 'Muted'}
              </button>
            </div>
            <div className="pt-2">
              <div className="flex justify-between font-mono text-[10px] text-slate-400 mb-1">
                <span>SFX Volume</span>
                <span className="font-bold text-orange-300">
                  {Math.round((audioSettings.sfxVolume ?? 0.85) * 100)}%
                </span>
              </div>
              <input
                data-nav="slider-sfx-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={audioSettings.sfxVolume ?? 0.85}
                onChange={(e) => handleSfxVolumeChange(parseFloat(e.target.value))}
                className="w-full accent-orange-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: Data Maintenance */}
        <div className="panel-notched border-2 border-rose-950/80 bg-slate-900/60 p-5 shadow-hard space-y-3">
          <h2 className="font-display text-base font-bold text-rose-400 uppercase flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span>Reset Local Session Data</span>
          </h2>
          <p className="font-mono text-xs text-slate-400">
            Clear browser cached credentials and reset local state.
          </p>

          {!showResetConfirm ? (
            <button
              data-nav="btn-request-reset"
              onClick={() => setShowResetConfirm(true)}
              className="border border-rose-800/80 bg-rose-950/40 px-3.5 py-1.5 font-mono text-xs font-bold text-rose-300 hover:border-rose-500 uppercase"
            >
              Reset Local Session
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
