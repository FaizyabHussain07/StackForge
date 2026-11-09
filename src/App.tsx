import React, { useState, useEffect } from 'react';
import { ActiveTab, PlayerProfile, PlayerStats, AudioSettings } from './types/game';
import {
  loadProfile,
  loadStats,
  saveStats,
  loadAudioSettings,
  saveAudioSettings,
} from './services/storage';
import { sound } from './services/audio';
import { Navigation } from './components/Navigation';
import { PlayScreen } from './components/PlayScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ManusAuthModal } from './components/ManusAuthModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('play');
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const [stats, setStats] = useState<PlayerStats>(loadStats);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(loadAudioSettings);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);

  // Sync initial audio muted state
  useEffect(() => {
    sound.setMuted(!audioSettings.soundEnabled);
    sound.setVolume(audioSettings.volume);
  }, []);

  // Global keyboard shortcuts for tabs & sound
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in an input
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      if (e.key === '1') {
        setActiveTab('play');
      } else if (e.key === '2') {
        setActiveTab('dashboard');
      } else if (e.key === '3') {
        setActiveTab('profile');
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleSound();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [audioSettings]);

  const handleToggleSound = () => {
    const nextEnabled = !audioSettings.soundEnabled;
    const updated = { ...audioSettings, soundEnabled: nextEnabled };
    setAudioSettings(updated);
    saveAudioSettings(updated);
    sound.setMuted(!nextEnabled);
  };

  const handleResetStats = () => {
    localStorage.removeItem('stackforge_stats');
    localStorage.removeItem('stackforge_runs');
    setStats({
      bestHeight: 0,
      bestScore: 0,
      totalGames: 0,
      totalBlocksStacked: 0,
      totalPerfectDrops: 0,
      highestCombo: 0,
    });
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 font-sans text-slate-100 antialiased">
      {/* Navigation Bar */}
      <Navigation
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setStats(loadStats());
        }}
        profile={profile}
        soundEnabled={audioSettings.soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* Main Content Area */}
      <main className="relative flex-1 overflow-hidden">
        {/* Play Screen */}
        <div className={`h-full w-full ${activeTab === 'play' ? 'block' : 'hidden'}`}>
          <PlayScreen
            profile={profile}
            onGoToDashboard={() => setActiveTab('dashboard')}
            onGoToProfile={() => setActiveTab('profile')}
          />
        </div>

        {/* Dashboard Screen */}
        {activeTab === 'dashboard' && (
          <DashboardScreen
            profile={profile}
            stats={stats}
            onPlayNow={() => setActiveTab('play')}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        )}

        {/* Profile Screen */}
        {activeTab === 'profile' && (
          <ProfileScreen
            profile={profile}
            stats={stats}
            onProfileUpdated={(updated) => setProfile(updated)}
            onOpenAuth={() => setIsAuthOpen(true)}
            onResetStats={handleResetStats}
          />
        )}
      </main>

      {/* Manus OAuth Modal */}
      <ManusAuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        profile={profile}
        onProfileUpdated={(updated) => setProfile(updated)}
      />
    </div>
  );
}
