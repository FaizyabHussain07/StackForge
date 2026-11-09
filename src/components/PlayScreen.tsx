import React, { useEffect, useRef, useState, useCallback } from 'react';
import { StackEngine, DropFeedback } from '../game/three/StackEngine';
import { PlayerProfile, PlayerStats, RunRecord } from '../types/game';
import { recordRun, loadStats } from '../services/storage';
import { sound } from '../services/audio';
import confetti from 'canvas-confetti';
import {
  Play,
  RotateCcw,
  Pause,
  Award,
  Zap,
  Crosshair,
  Flame,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
} from 'lucide-react';

interface PlayScreenProps {
  profile: PlayerProfile;
  onGoToDashboard: () => void;
  onGoToProfile: () => void;
}

export const PlayScreen: React.FC<PlayScreenProps> = ({
  profile,
  onGoToDashboard,
  onGoToProfile,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<StackEngine | null>(null);

  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover'>('idle');
  const [stats, setStats] = useState<PlayerStats>(loadStats);
  const [currentHeight, setCurrentHeight] = useState<number>(0);
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [lastFeedback, setLastFeedback] = useState<DropFeedback | null>(null);
  const [feedbackFade, setFeedbackFade] = useState<boolean>(false);
  const [lastRunResult, setLastRunResult] = useState<RunRecord | null>(null);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);

  // Initialize Three.js engine once
  useEffect(() => {
    if (!mountRef.current) return;

    const engine = new StackEngine();
    engineRef.current = engine;

    engine.init(
      mountRef.current,
      (record: RunRecord) => {
        // Game Over callback
        record.playerName = profile.displayName;
        record.isGuest = profile.isGuest;
        const updatedStats = recordRun(record);
        setStats(updatedStats);
        setLastRunResult(record);

        const isNewBest = record.score >= updatedStats.bestScore && record.score > 0;
        setIsNewRecord(isNewBest);

        if (isNewBest) {
          try {
            confetti({
              particleCount: 80,
              spread: 70,
              origin: { y: 0.6 },
              colors: ['#38bdf8', '#fbbf24', '#f43f5e', '#a855f7'],
            });
          } catch (e) {}
        }

        setGameState('gameover');
      },
      (feedback: DropFeedback) => {
        // Drop feedback
        setCurrentHeight(feedback.height);
        setCurrentScore(feedback.score);
        setCombo(feedback.combo);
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
  }, [profile]);

  // Handle Drop Action
  const handleDrop = useCallback(() => {
    if (gameState === 'idle') {
      sound.playClick();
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
    setCurrentHeight(0);
    setCurrentScore(0);
    setCombo(0);
    setLastFeedback(null);
    setGameState('playing');
    engineRef.current?.start();
  };

  const handleRestart = () => {
    sound.playClick();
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

  return (
    <div className="relative h-[calc(100vh-61px)] w-full overflow-hidden bg-slate-950">
      {/* 3D WebGL Canvas Container */}
      <div
        ref={mountRef}
        onClick={gameState === 'playing' || gameState === 'idle' ? handleDrop : undefined}
        className="absolute inset-0 h-full w-full cursor-pointer select-none"
      />

      {/* Grid Scanline Overlay */}
      <div className="pointer-events-none absolute inset-0 arcade-grid opacity-30" />

      {/* TOP HUD: Height & Score */}
      <div className="pointer-events-none absolute top-4 left-0 right-0 z-10 flex justify-between px-4 sm:px-8">
        {/* Height counter */}
        <div className="flex flex-col">
          <span className="font-mono text-xs font-bold tracking-widest text-slate-400 uppercase">
            Tower Height
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-4xl sm:text-5xl font-black text-white text-outline">
              {currentHeight}
            </span>
            <span className="font-mono text-xs font-bold text-amber-400">LVL</span>
          </div>
        </div>

        {/* Combo Streak Notification Center */}
        <div className="flex flex-col items-center">
          {combo > 1 && (
            <div className="animate-bounce">
              <div className="flex items-center gap-1.5 border-2 border-amber-400 bg-amber-500/20 px-3 py-1 font-display text-base sm:text-lg font-black text-amber-300 shadow-hard-amber">
                <Flame className="h-5 w-5 text-amber-400 fill-amber-400" />
                <span>COMBO x{combo}</span>
              </div>
            </div>
          )}

          {lastFeedback && !feedbackFade && (
            <div className="mt-1 transition-opacity duration-300">
              {lastFeedback.type === 'surge' && (
                <span className="border border-emerald-400 bg-emerald-950/80 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                  ✨ PERFECT SURGE: EXPANDED
                </span>
              )}
              {lastFeedback.type === 'perfect' && (
                <span className="border border-cyan-400 bg-cyan-950/80 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300">
                  ⭐ PERFECT DROP
                </span>
              )}
              {lastFeedback.type === 'slice' && lastFeedback.sliceSize && (
                <span className="border border-rose-500/60 bg-rose-950/80 px-2 py-0.5 font-mono text-xs font-bold text-rose-300">
                  CHOPPED -{lastFeedback.sliceSize}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Score & Best */}
        <div className="flex flex-col items-end">
          <span className="font-mono text-xs font-bold tracking-widest text-slate-400 uppercase">
            Score
          </span>
          <span className="font-display text-3xl sm:text-4xl font-black text-amber-400 text-outline">
            {currentScore}
          </span>
          <div className="flex items-center gap-1 font-mono text-[11px] text-slate-400">
            <Trophy className="h-3 w-3 text-amber-500" />
            <span>BEST: {Math.max(stats.bestScore, currentScore)}</span>
          </div>
        </div>
      </div>

      {/* TOP CONTROLS: Pause button */}
      {gameState === 'playing' && (
        <div className="absolute top-4 right-4 z-20 sm:hidden">
          <button
            data-nav="btn-pause-mobile"
            onClick={(e) => {
              e.stopPropagation();
              handlePause();
            }}
            className="flex h-10 w-10 items-center justify-center border-2 border-slate-700 bg-slate-900/90 text-slate-200"
          >
            <Pause className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* BOTTOM ACTION PROMPT (During Active Play) */}
      {gameState === 'playing' && (
        <div className="pointer-events-none absolute bottom-6 left-0 right-0 z-10 flex flex-col items-center justify-center px-4">
          <div className="btn-skew border-2 border-slate-700 bg-slate-950/90 px-6 py-2.5 shadow-hard">
            <div className="flex items-center gap-2 font-display text-sm font-bold tracking-wider text-slate-300 uppercase">
              <Crosshair className="h-4 w-4 text-amber-400" />
              <span>TAP ANYWHERE OR PRESS [SPACE] TO DROP</span>
            </div>
          </div>
        </div>
      )}

      {/* IDLE / START OVERLAY */}
      {gameState === 'idle' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="panel-notched-lg relative max-w-md w-full border-2 border-amber-400 bg-slate-900 p-6 sm:p-8 text-center shadow-hard-lg">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border-2 border-amber-400 bg-amber-500/20 font-display text-2xl font-black text-amber-400 shadow-hard-amber">
              SF
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-black tracking-wider text-white text-outline">
              STACKFORGE
            </h1>
            <p className="mt-1 font-mono text-xs tracking-wider text-amber-400 uppercase">
              3D Manual Precision Stacker
            </p>

            <div className="my-5 border-y border-slate-800 py-3 text-left">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Player Profile:</span>
                <span className="font-bold text-slate-200 flex items-center gap-1">
                  <span>{profile.avatar}</span>
                  <span>{profile.displayName}</span>
                  {profile.isGuest && (
                    <span className="rounded bg-amber-500/20 px-1 text-[9px] text-amber-400">
                      Guest
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Current Best Height:</span>
                <span className="font-bold text-amber-400">{stats.bestHeight} Floors</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs font-mono text-slate-400">
                <span>Current Best Score:</span>
                <span className="font-bold text-amber-400">{stats.bestScore} PTS</span>
              </div>
            </div>

            <p className="font-heading text-xs text-slate-300 mb-6">
              Align blocks with precision. Perfect drops grant bonus points and combo streaks. Partial
              overlaps slice off the excess!
            </p>

            <button
              data-nav="btn-start-game"
              onClick={handleStartGame}
              className="btn-skew w-full border-2 border-amber-400 bg-amber-400 py-3 font-display text-lg font-black tracking-wider text-slate-950 shadow-hard-amber hover:bg-amber-300"
            >
              <div className="flex items-center justify-center gap-2">
                <Play className="h-5 w-5 fill-slate-950" />
                <span>FORGE TOWER [SPACE]</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {gameState === 'paused' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="panel-notched max-w-sm w-full border-2 border-cyan-400 bg-slate-900 p-6 text-center shadow-hard-cyan">
            <h2 className="font-display text-2xl font-black text-cyan-400 text-outline">
              GAME PAUSED
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-400 uppercase">
              Current Floor: {currentHeight} | Score: {currentScore}
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                data-nav="btn-resume"
                onClick={handleResume}
                className="btn-skew border-2 border-cyan-400 bg-cyan-400 py-2.5 font-display text-sm font-bold tracking-wider text-slate-950 shadow-hard-cyan hover:bg-cyan-300 uppercase"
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

      {/* GAME OVER MODAL */}
      {gameState === 'gameover' && lastRunResult && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/85 p-4 animate-in fade-in duration-300">
          <div className="panel-notched-lg relative max-w-md w-full border-2 border-rose-500 bg-slate-900 p-6 sm:p-8 text-center shadow-hard-rose">
            {isNewRecord && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 border border-amber-400 bg-amber-500 px-3 py-0.5 font-display text-xs font-black text-slate-950 shadow-hard-amber">
                🏆 NEW PERSONAL RECORD!
              </div>
            )}

            <h2 className="font-display text-3xl font-black tracking-wider text-rose-500 text-outline">
              TOWER COLLAPSED
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-400 uppercase">Run Summary</p>

            {/* Score & Height showcase */}
            <div className="my-6 grid grid-cols-2 gap-3">
              <div className="border-2 border-slate-800 bg-slate-950/80 p-3 shadow-hard">
                <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                  Final Height
                </span>
                <div className="font-display text-3xl font-black text-white">
                  {lastRunResult.height}
                </div>
                <span className="font-mono text-[10px] text-amber-400">Floors Stacked</span>
              </div>

              <div className="border-2 border-slate-800 bg-slate-950/80 p-3 shadow-hard">
                <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                  Final Score
                </span>
                <div className="font-display text-3xl font-black text-amber-400">
                  {lastRunResult.score}
                </div>
                <span className="font-mono text-[10px] text-slate-400">Points</span>
              </div>
            </div>

            {/* Precision Stats */}
            <div className="space-y-2 border-y border-slate-800 py-3 text-xs font-mono">
              <div className="flex justify-between text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Perfect Drops:</span>
                </span>
                <span className="font-bold text-cyan-400">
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
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  <span>Max Combo Streak:</span>
                </span>
                <span className="font-bold text-amber-400">x{lastRunResult.maxCombo}</span>
              </div>
            </div>

            {/* Leaderboard status note */}
            <div className="mt-3 text-left">
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                <TrendingUp className="h-3 w-3 text-cyan-400" />
                <span>
                  Submitted as{' '}
                  <strong className="text-white">{lastRunResult.playerName}</strong> (
                  {lastRunResult.isGuest ? 'Guest Board' : 'Manus Verified'})
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                data-nav="btn-play-again"
                onClick={handleRestart}
                className="btn-skew flex-1 border-2 border-amber-400 bg-amber-400 py-3 font-display text-sm font-bold tracking-wider text-slate-950 shadow-hard-amber hover:bg-amber-300 uppercase"
              >
                <div className="flex items-center justify-center gap-1.5">
                  <RotateCcw className="h-4 w-4" />
                  <span>PLAY AGAIN [SPACE]</span>
                </div>
              </button>

              <button
                data-nav="btn-view-board"
                onClick={() => {
                  sound.playClick();
                  onGoToDashboard();
                }}
                className="btn-skew border-2 border-slate-700 bg-slate-800 px-4 py-3 font-display text-sm font-bold tracking-wider text-slate-200 shadow-hard hover:border-slate-500 uppercase"
              >
                <div className="flex items-center justify-center gap-1">
                  <span>Leaderboard</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function Trophy({ className }: { className?: string }) {
  return <Award className={className} />;
}
