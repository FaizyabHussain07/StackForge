import React, { useEffect, useRef, useState, useCallback } from 'react';
import { StackEngine, DropFeedback } from '../game/three/StackEngine';
import { PlayerProfile, PlayerStats, RunRecord, GameTheme } from '../types/game';
import { saveRunToFirestore } from '../services/firestoreService';
import { sound } from '../services/audio';
import { THEMES } from '../game/themes';
import confetti from 'canvas-confetti';
import {
  Play,
  RotateCcw,
  Pause,
  Award,
  Trophy,
  Zap,
  Crosshair,
  Flame,
  ArrowRight,
  Share2,
  Tv,
  Palette,
  CloudUpload,
  AlertTriangle,
  Music,
  Volume2,
} from 'lucide-react';

interface PlayScreenProps {
  profile: PlayerProfile;
  stats: PlayerStats;
  currentTheme: GameTheme;
  onChangeTheme: (theme: GameTheme) => void;
  onGoToDashboard: () => void;
  onGoToProfile: () => void;
  onStatsUpdated: (updated: PlayerStats) => void;
  onShareRun: (run: RunRecord) => void;
  onWatchReplay: (run: RunRecord) => void;
}

export const PlayScreen: React.FC<PlayScreenProps> = ({
  profile,
  stats,
  currentTheme,
  onChangeTheme,
  onGoToDashboard,
  onGoToProfile,
  onStatsUpdated,
  onShareRun,
  onWatchReplay,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<StackEngine | null>(null);

  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  const [currentHeight, setCurrentHeight] = useState<number>(0);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [currentSpeed, setCurrentSpeed] = useState<number>(2.3);
  const [lastFeedback, setLastFeedback] = useState<DropFeedback | null>(null);
  const [feedbackFade, setFeedbackFade] = useState<boolean>(false);
  const [lastRunResult, setLastRunResult] = useState<RunRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [isSavingToFirestore, setIsSavingToFirestore] = useState<boolean>(false);
  const [showThemePicker, setShowThemePicker] = useState<boolean>(false);
  const [showAudioQuick, setShowAudioQuick] = useState<boolean>(false);
  const [quickAudioState, setQuickAudioState] = useState(sound.getSettings());

  // Initialize Three.js engine once
  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new StackEngine(currentTheme);
    engineRef.current = engine;

    engine.init(
      mountRef.current,
      async (record: RunRecord) => {
        record.userId = profile.id;
        record.playerName = profile.displayName;
        record.avatar = profile.avatar;
        record.theme = currentTheme;
        record.isGuest = profile.isGuest;
        setLastRunResult(record);

        const isNewBest = record.score > stats.bestScore && record.score > 0;
        setIsNewRecord(isNewBest);

        if (isNewBest) {
          try {
            confetti({
              particleCount: 120,
              spread: 85,
              origin: { y: 0.6 },
              colors: ['#f97316', '#fbbf24', '#ef4444', '#10b981', '#38bdf8'],
            });
          } catch (e) {}
        }

        setGameState('gameover');

        setIsSavingToFirestore(true);
        try {
          const updated = await saveRunToFirestore(profile, record);
          onStatsUpdated(updated);
        } catch (e) {
          console.error('Failed to sync run to Firestore:', e);
        } finally {
          setIsSavingToFirestore(false);
        }
      },
      (feedback: DropFeedback) => {
        setCurrentHeight(feedback.height);
        setCurrentScore(feedback.score);
        setCombo(feedback.combo);
        setCurrentSpeed(feedback.speed);
        setLastFeedback(feedback);
        setFeedbackFade(false);

        setTimeout(() => {
          setFeedbackFade(true);
        }, 900);
      }
    );

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [profile, stats.bestScore, currentTheme, onStatsUpdated]);

  // Sync theme changes with engine
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setTheme(currentTheme);
    }
  }, [currentTheme]);

  const handleDrop = useCallback(() => {
    if (gameState === 'idle') {
      sound.playClick();
      sound.startBgm();
      setGameState('playing');
      engineRef.current?.start();
      return;
    }

    if (gameState === 'playing') {
      engineRef.current?.dropBlock();
    }
  }, [gameState]);

  // Keyboard navigation & controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'gameover') {
          handleRestart();
        } else {
          handleDrop();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        if (gameState === 'playing') {
          handlePause();
        } else if (gameState === 'paused') {
          handleResume();
        }
      } else if (e.code === 'Enter') {
        if (gameState === 'gameover') {
          handleRestart();
        } else if (gameState === 'idle') {
          handleDrop();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleDrop]);

  const handleStartGame = () => {
    sound.playClick();
    sound.startBgm();
    setCurrentHeight(0);
    setCurrentScore(0);
    setCombo(0);
    setLastFeedback(null);
    setGameState('playing');
    engineRef.current?.start();
  };

  const handleRestart = () => {
    sound.playClick();
    sound.startBgm();
    setCurrentHeight(0);
    setCurrentScore(0);
    setCombo(0);
    setLastFeedback(null);
    setGameState('playing');
    engineRef.current?.start();
  };

  const handlePause = () => {
    sound.playClick();
    setGameState('paused');
    engineRef.current?.setPaused(true);
  };

  const handleResume = () => {
    sound.playClick();
    setGameState('playing');
    engineRef.current?.setPaused(false);
  };

  const handleSelectTheme = (t: GameTheme) => {
    sound.playClick();
    onChangeTheme(t);
    engineRef.current?.setTheme(t);
    setShowThemePicker(false);
  };

  const activeThemeConfig = THEMES[currentTheme];

  return (
    <div className="relative h-[calc(100vh-61px)] w-full overflow-hidden bg-slate-950">
      {/* 3D WebGL Canvas Container */}
      <div
        ref={mountRef}
        onClick={gameState === 'playing' || gameState === 'idle' ? handleDrop : undefined}
        className="absolute inset-0 h-full w-full cursor-pointer select-none"
      />

      {/* Grid Scanline Overlay */}
      <div className="pointer-events-none absolute inset-0 arcade-grid opacity-25" />

      {/* TOP HUD: Height & Score */}
      <div className="pointer-events-none absolute top-4 left-0 right-0 z-10 flex justify-between px-3 sm:px-8">
        {/* Height counter */}
        <div className="flex flex-col">
          <span className="font-mono text-[10px] sm:text-xs font-bold tracking-widest text-orange-400 uppercase">
            Tower Floor
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-4xl sm:text-5xl font-black text-white text-outline">
              {currentHeight}
            </span>
            <span className="font-mono text-xs font-bold text-amber-400">LVL</span>
          </div>

          {/* Speed / Velocity Gauge */}
          {gameState === 'playing' && (
            <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-amber-300">
              <Zap className="h-3 w-3 text-amber-400" />
              <span>SPEED: {(currentSpeed).toFixed(1)}x</span>
            </div>
          )}
        </div>

        {/* Combo Streak & Speed Warning Center */}
        <div className="flex flex-col items-center">
          {combo > 1 && (
            <div className="animate-bounce">
              <div className="flex items-center gap-1.5 border-2 border-orange-500 bg-gradient-to-r from-amber-600/40 to-orange-600/50 px-3 py-1 font-display text-sm sm:text-base font-black text-amber-200 shadow-hard-amber">
                <Flame className="h-4 w-4 text-orange-400 fill-orange-400 animate-pulse" />
                <span>COMBO x{combo}</span>
              </div>
            </div>
          )}

          {/* Altitude Acceleration Warning */}
          {currentHeight >= 30 ? (
            <div className="mt-1 border border-rose-500 bg-rose-950/80 px-2 py-0.5 font-mono text-[10px] font-black text-rose-300 animate-pulse">
              ⚠️ HYPER VELOCITY DANGER ZONE!
            </div>
          ) : currentHeight >= 15 ? (
            <div className="mt-1 border border-amber-400 bg-amber-950/80 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              ⚡ ALTITUDE SPEED INCREASED
            </div>
          ) : null}

          {lastFeedback && !feedbackFade && (
            <div className="mt-1 transition-opacity duration-300">
              {lastFeedback.type === 'surge' && (
                <span className="border-2 border-amber-400 bg-amber-950/90 px-2.5 py-0.5 font-mono text-xs font-black text-amber-300 shadow-hard-amber">
                  ✨ FORGE SURGE: EXPANDED
                </span>
              )}
              {lastFeedback.type === 'perfect' && (
                <span className="border border-orange-400 bg-orange-950/90 px-2.5 py-0.5 font-mono text-xs font-bold text-orange-300">
                  ⭐ PERFECT HIT
                </span>
              )}
              {lastFeedback.type === 'slice' && lastFeedback.sliceSize && (
                <span className="border border-rose-500/80 bg-rose-950/90 px-2.5 py-0.5 font-mono text-xs font-bold text-rose-300">
                  SLICED -{lastFeedback.sliceSize}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Score & Best */}
        <div className="flex flex-col items-end">
          <span className="font-mono text-[10px] sm:text-xs font-bold tracking-widest text-orange-400 uppercase">
            Score
          </span>
          <span className="font-display text-3xl sm:text-4xl font-black text-amber-300 text-outline">
            {currentScore}
          </span>
          <div className="flex items-center gap-1 font-mono text-[10px] sm:text-[11px] text-slate-400">
            <Trophy className="h-3 w-3 text-amber-400" />
            <span>BEST: {Math.max(stats.bestScore, currentScore)}</span>
          </div>
        </div>
      </div>

      {/* TOP CONTROLS: Theme Switcher & Pause */}
      <div className="absolute top-4 right-3 sm:right-6 z-20 flex items-center gap-2">
        {/* Theme Selector Toggle */}
        <div className="relative">
          <button
            data-nav="btn-theme-selector"
            onClick={(e) => {
              e.stopPropagation();
              setShowThemePicker(!showThemePicker);
            }}
            title="Switch Stacking Arena Theme"
            className="flex items-center gap-1.5 border-2 border-orange-500/80 bg-slate-900/90 px-2.5 py-1.5 font-mono text-xs font-bold text-amber-300 shadow-hard hover:border-amber-400 transition-colors"
          >
            <span className="text-sm">{activeThemeConfig.icon}</span>
            <span className="hidden sm:inline">{activeThemeConfig.name}</span>
          </button>

          {showThemePicker && (
            <div className="panel-notched absolute top-full right-0 mt-2 w-56 border-2 border-orange-500 bg-slate-900 p-2 shadow-hard-amber z-30">
              <div className="font-mono text-[10px] font-bold text-orange-400 uppercase px-2 py-1">
                Select Arena Theme:
              </div>
              <div className="space-y-1">
                {(Object.keys(THEMES) as GameTheme[]).map((tKey) => {
                  const t = THEMES[tKey];
                  return (
                    <button
                      key={tKey}
                      data-nav={`btn-select-theme-${tKey}`}
                      onClick={() => handleSelectTheme(tKey)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-left font-mono text-xs transition-colors rounded ${
                        currentTheme === tKey
                          ? 'bg-orange-500 text-slate-950 font-bold'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="text-base">{t.icon}</span>
                      <div className="flex-1">
                        <div>{t.name}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Quick Audio Mixer Toggle */}
        <div className="relative">
          <button
            data-nav="btn-quick-audio"
            onClick={(e) => {
              e.stopPropagation();
              setShowAudioQuick(!showAudioQuick);
              setQuickAudioState(sound.getSettings());
            }}
            title="Adjust Arcade Music & Sound Effects"
            className="flex h-9 w-9 items-center justify-center border-2 border-orange-500/80 bg-slate-900/90 text-amber-300 shadow-hard hover:border-amber-400 transition-colors"
          >
            <Music className="h-4 w-4" />
          </button>

          {showAudioQuick && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="panel-notched absolute top-full right-0 mt-2 w-64 border-2 border-orange-500 bg-slate-900 p-3 shadow-hard-amber z-30 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="font-mono text-[10px] font-bold text-orange-400 uppercase">
                  Arcade Audio Mixer
                </span>
                <span className="font-mono text-[9px] text-slate-400">126 BPM BGM</span>
              </div>

              {/* Music BGM */}
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-amber-300 font-bold">Arcade Music</span>
                  <button
                    onClick={() => {
                      const next = !quickAudioState.musicEnabled;
                      sound.setMusicEnabled(next);
                      if (next) sound.startBgm();
                      setQuickAudioState(sound.getSettings());
                    }}
                    className={`border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                      quickAudioState.musicEnabled
                        ? 'border-emerald-500 bg-emerald-950/60 text-emerald-300'
                        : 'border-slate-700 bg-slate-800 text-slate-500'
                    }`}
                  >
                    {quickAudioState.musicEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={quickAudioState.musicVolume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    sound.setMusicVolume(v);
                    setQuickAudioState(sound.getSettings());
                  }}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              {/* SFX */}
              <div>
                <div className="flex items-center justify-between text-xs font-mono mb-1">
                  <span className="text-orange-300 font-bold">Sound Effects</span>
                  <span className="text-[10px] text-slate-400">
                    {Math.round(quickAudioState.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={quickAudioState.sfxVolume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    sound.setSfxVolume(v);
                    setQuickAudioState(sound.getSettings());
                  }}
                  className="w-full accent-orange-400 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {gameState === 'playing' && (
          <button
            data-nav="btn-pause-header"
            onClick={(e) => {
              e.stopPropagation();
              handlePause();
            }}
            className="flex h-9 w-9 items-center justify-center border-2 border-orange-500/60 bg-slate-900/90 text-orange-200 shadow-hard"
          >
            <Pause className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* BOTTOM ACTION PROMPT */}
      {gameState === 'playing' && (
        <div className="pointer-events-none absolute bottom-6 left-0 right-0 z-10 flex flex-col items-center justify-center px-4">
          <div className="btn-skew border-2 border-orange-500 bg-slate-950/90 px-6 py-2.5 shadow-hard-amber">
            <div className="flex items-center gap-2 font-display text-xs sm:text-sm font-bold tracking-wider text-amber-300 uppercase">
              <Crosshair className="h-4 w-4 text-orange-400" />
              <span>TAP ANYWHERE OR PRESS [SPACE] TO STACK</span>
            </div>
          </div>
        </div>
      )}

      {/* IDLE / START OVERLAY */}
      {gameState === 'idle' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="panel-notched-lg relative max-w-md w-full border-2 border-orange-500 bg-slate-900 p-6 sm:p-8 text-center shadow-hard-amber">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border-2 border-orange-500 bg-orange-600/20 font-display text-2xl font-black text-orange-400 shadow-hard-amber">
              <Flame className="h-7 w-7 text-orange-400" />
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-outline">
              STACKFORGE
            </h1>
            <p className="mt-1 font-mono text-xs tracking-wider text-orange-400 uppercase">
              3D Stacking • Live Leaderboard • Instant Replays
            </p>

            <div className="my-5 border-y border-orange-950/80 bg-slate-950/40 p-3 text-left">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Active Architect:</span>
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <span className="text-base">{profile.avatar}</span>
                  <span className="text-amber-200">{profile.displayName}</span>
                  {profile.isGuest && (
                    <span className="rounded bg-orange-500/20 px-1 text-[9px] text-orange-400">
                      Guest
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Personal Best Floor:</span>
                <span className="font-bold text-amber-400">{stats.bestHeight} Floors</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Personal Best Score:</span>
                <span className="font-bold text-amber-400">{stats.bestScore} PTS</span>
              </div>
            </div>

            <button
              data-nav="btn-start-game"
              onClick={handleStartGame}
              className="btn-skew w-full border-2 border-orange-400 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-400 py-3 font-display text-lg font-black tracking-wider text-slate-950 shadow-hard-amber hover:opacity-95"
            >
              <div className="flex items-center justify-center gap-2">
                <Play className="h-5 w-5 fill-slate-950" />
                <span>IGNITE FORGE [SPACE]</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {gameState === 'paused' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="panel-notched max-w-sm w-full border-2 border-amber-400 bg-slate-900 p-6 text-center shadow-hard-amber">
            <h2 className="font-display text-2xl font-black text-amber-400 text-outline">
              FORGE PAUSED
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-400 uppercase">
              Floor: {currentHeight} | Score: {currentScore}
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                data-nav="btn-resume"
                onClick={handleResume}
                className="btn-skew border-2 border-amber-400 bg-amber-400 py-2.5 font-display text-sm font-bold tracking-wider text-slate-950 shadow-hard-amber hover:bg-amber-300 uppercase"
              >
                <div>Resume [Esc / P]</div>
              </button>

              <button
                data-nav="btn-restart-pause"
                onClick={handleRestart}
                className="btn-skew border-2 border-slate-700 bg-slate-800 py-2.5 font-display text-sm font-bold tracking-wider text-slate-200 shadow-hard hover:bg-slate-700 uppercase"
              >
                <div className="flex items-center justify-center gap-1.5">
                  <RotateCcw className="h-4 w-4" />
                  <span>Restart Run</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL (With Snapshot Sharing & Replay) */}
      {gameState === 'gameover' && lastRunResult && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/85 p-3 sm:p-4 animate-in fade-in duration-300 overflow-y-auto">
          <div className="panel-notched-lg relative max-w-md w-full border-2 border-orange-500 bg-slate-900 p-5 sm:p-7 text-center shadow-hard-amber my-auto">
            {isNewRecord && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 border-2 border-amber-400 bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-0.5 font-display text-xs font-black text-slate-950 shadow-hard-amber">
                🔥 NEW PERSONAL BEST!
              </div>
            )}

            <h2 className="font-display text-3xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-rose-400 text-outline">
              FORGE COLLAPSED
            </h2>
            <p className="mt-1 font-mono text-xs text-orange-300/80 uppercase">Run Summary</p>

            {/* Score & Height showcase */}
            <div className="my-5 grid grid-cols-2 gap-3">
              <div className="border-2 border-orange-950 bg-slate-950/90 p-3 shadow-hard">
                <span className="font-mono text-[10px] font-bold text-orange-400 uppercase">
                  Final Height
                </span>
                <div className="font-display text-3xl font-black text-white">
                  {lastRunResult.height}
                </div>
                <span className="font-mono text-[10px] text-amber-400">Floors Stacked</span>
              </div>

              <div className="border-2 border-orange-950 bg-slate-950/90 p-3 shadow-hard">
                <span className="font-mono text-[10px] font-bold text-orange-400 uppercase">
                  Final Score
                </span>
                <div className="font-display text-3xl font-black text-amber-300">
                  {lastRunResult.score}
                </div>
                <span className="font-mono text-[10px] text-slate-400">Points</span>
              </div>
            </div>

            {/* Precision Stats */}
            <div className="space-y-1.5 border-y border-orange-950/80 py-2.5 text-xs font-mono">
              <div className="flex justify-between text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-amber-400" />
                  <span>Perfect Drops:</span>
                </span>
                <span className="font-bold text-amber-300">
                  {lastRunResult.perfectDrops} / {lastRunResult.totalDrops}
                </span>
              </div>

              <div className="flex justify-between text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Crosshair className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Drop Accuracy:</span>
                </span>
                <span className="font-bold text-emerald-400">{lastRunResult.accuracy}%</span>
              </div>

              <div className="flex justify-between text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-orange-400" />
                  <span>Max Combo Streak:</span>
                </span>
                <span className="font-bold text-orange-400">x{lastRunResult.maxCombo}</span>
              </div>
            </div>

            {/* Social Share & Replay Showcase Bar */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                data-nav="btn-share-snapshot"
                onClick={() => onShareRun(lastRunResult)}
                className="btn-skew border-2 border-amber-400 bg-amber-400/20 hover:bg-amber-400 hover:text-slate-950 text-amber-300 p-2.5 font-display text-xs font-black tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-hard transition-all"
              >
                <Share2 className="h-4 w-4" />
                <span>Snapshot & Share</span>
              </button>

              <button
                data-nav="btn-watch-replay-gameover"
                onClick={() => onWatchReplay(lastRunResult)}
                className="btn-skew border-2 border-orange-500 bg-orange-600/20 hover:bg-orange-500 hover:text-slate-950 text-orange-300 p-2.5 font-display text-xs font-black tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-hard transition-all"
              >
                <Tv className="h-4 w-4" />
                <span>Watch 3D Replay</span>
              </button>
            </div>

            {/* Play Again & Leaderboard */}
            <div className="mt-3 flex gap-2">
              <button
                data-nav="btn-play-again"
                onClick={handleRestart}
                className="btn-skew flex-1 border-2 border-orange-400 bg-gradient-to-r from-amber-400 to-orange-500 py-3 font-display text-sm font-bold tracking-wider text-slate-950 shadow-hard-amber hover:opacity-95 uppercase flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>PLAY AGAIN [SPACE]</span>
              </button>

              <button
                data-nav="btn-view-board"
                onClick={() => {
                  sound.playClick();
                  onGoToDashboard();
                }}
                className="btn-skew border-2 border-slate-700 bg-slate-800 px-3 font-display text-xs font-bold text-slate-200 shadow-hard hover:border-orange-500 uppercase flex items-center justify-center"
              >
                <Trophy className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
