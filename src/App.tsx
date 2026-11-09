import React, { useState, useEffect } from 'react';
import { ActiveTab, PlayerProfile, PlayerStats, AudioSettings, GameTheme, RunRecord } from './types/game';
import {
  loadProfile,
  loadStats,
  loadAudioSettings,
  saveAudioSettings,
  saveProfile,
} from './services/storage';
import { auth, testConnection } from './services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getOrCreateUserProfile, getUserStatsFromFirestore } from './services/firestoreService';
import { sound } from './services/audio';
import { Navigation } from './components/Navigation';
import { PlayScreen } from './components/PlayScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { FirebaseAuthModal } from './components/FirebaseAuthModal';
import { ShareSnapshotModal } from './components/ShareSnapshotModal';
import { ReplayModal } from './components/ReplayModal';
import { Flame, Trophy } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('play');
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const [stats, setStats] = useState<PlayerStats>(loadStats);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(loadAudioSettings);
  const [currentTheme, setCurrentTheme] = useState<GameTheme>('magma');
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isFirestoreConnected, setIsFirestoreConnected] = useState<boolean>(false);

  // Modals for Social Sharing & Replay Watching
  const [shareRunData, setShareRunData] = useState<RunRecord | null>(null);
  const [replayRunData, setReplayRunData] = useState<RunRecord | null>(null);

  // Incoming referral challenge alert
  const [challengeNotice, setChallengeNotice] = useState<string | null>(null);

  // Initial connection test & Auth listener & URL Query parameters
  useEffect(() => {
    testConnection().then((connected) => {
      setIsFirestoreConnected(connected);
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const cloudProfile = await getOrCreateUserProfile(user.uid, user.email, false);
          const cloudStats = await getUserStatsFromFirestore(user.uid);
          setProfile(cloudProfile);
          setStats(cloudStats);
        } catch (err) {
          console.error('Error synchronizing with Firestore:', err);
        }
      } else {
        // Guest mode: local storage profile and stats
        setProfile(loadProfile());
        setStats(loadStats());
      }
    });

    // Check URL parameters for challenge or replay
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const refScore = params.get('score');
      const refFloor = params.get('floor');
      const replayId = params.get('replay');

      if (refScore && refFloor) {
        setChallengeNotice(`🔥 INCOMING CHALLENGE: Rival reached Floor ${refFloor} (${refScore} PTS)! Can you beat it?`);
        setTimeout(() => setChallengeNotice(null), 8000);
      }

      if (replayId && refFloor) {
        // Automatically cue replay modal if link requested replay
        setReplayRunData({
          id: replayId,
          playerName: 'Rival Architect',
          height: parseInt(refFloor, 10) || 20,
          score: parseInt(refScore || '1500', 10),
          perfectDrops: Math.floor((parseInt(refFloor, 10) || 20) * 0.45),
          totalDrops: parseInt(refFloor, 10) || 20,
          maxCombo: 4,
          accuracy: 82,
          isGuest: true,
          timestamp: Date.now(),
        });
      }
    }

    return () => unsubscribe();
  }, []);

  // Sync initial audio muted state
  useEffect(() => {
    sound.setMuted(!audioSettings.soundEnabled);
    sound.setVolume(audioSettings.volume);
  }, []);

  // Global keyboard shortcuts for tabs & sound
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
        onTabChange={(tab) => setActiveTab(tab)}
        profile={profile}
        soundEnabled={audioSettings.soundEnabled}
        onToggleSound={handleToggleSound}
        onOpenAuth={() => setIsAuthOpen(true)}
        isFirestoreConnected={isFirestoreConnected}
      />

      {/* Referral Challenge Alert Banner */}
      {challengeNotice && (
        <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-rose-600 px-4 py-2 font-display text-xs sm:text-sm font-black text-slate-950 text-center shadow-hard animate-pulse z-40 flex items-center justify-center gap-2">
          <Flame className="h-4 w-4 fill-slate-950" />
          <span>{challengeNotice}</span>
          <button
            onClick={() => setChallengeNotice(null)}
            className="ml-2 font-mono text-xs underline cursor-pointer"
          >
            [Dismiss]
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="relative flex-1 overflow-hidden">
        {/* Play Screen */}
        <div className={`h-full w-full ${activeTab === 'play' ? 'block' : 'hidden'}`}>
          <PlayScreen
            profile={profile}
            stats={stats}
            currentTheme={currentTheme}
            onChangeTheme={(t) => setCurrentTheme(t)}
            onGoToDashboard={() => setActiveTab('dashboard')}
            onGoToProfile={() => setActiveTab('profile')}
            onStatsUpdated={(updated) => setStats(updated)}
            onShareRun={(run) => setShareRunData(run)}
            onWatchReplay={(run) => setReplayRunData(run)}
          />
        </div>

        {/* Dashboard Screen */}
        {activeTab === 'dashboard' && (
          <DashboardScreen
            profile={profile}
            stats={stats}
            onPlayNow={() => setActiveTab('play')}
            onOpenAuth={() => setIsAuthOpen(true)}
            onWatchReplay={(run) => setReplayRunData(run)}
            onShareRun={(run) => setShareRunData(run)}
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

      {/* Firebase Auth Modal */}
      <FirebaseAuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        profile={profile}
        onProfileUpdated={(updated) => setProfile(updated)}
      />

      {/* Social Sharing & Snapshot Generator Modal */}
      {shareRunData && (
        <ShareSnapshotModal
          isOpen={!!shareRunData}
          onClose={() => setShareRunData(null)}
          run={shareRunData}
          profile={profile}
        />
      )}

      {/* 3D Replay Theater Modal */}
      {replayRunData && (
        <ReplayModal
          isOpen={!!replayRunData}
          onClose={() => setReplayRunData(null)}
          run={replayRunData}
          onPlayChallenge={() => {
            setReplayRunData(null);
            setActiveTab('play');
          }}
        />
      )}
    </div>
  );
}
