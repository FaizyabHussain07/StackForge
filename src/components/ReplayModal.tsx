import React, { useRef, useEffect, useState } from 'react';
import { StackEngine } from '../game/three/StackEngine';
import { RunRecord, ReplayStep } from '../types/game';
import { sound } from '../services/audio';
import { loadRecentRuns } from '../services/storage';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  FastForward,
  Award,
  Zap,
  Flame,
  CheckCircle2,
  Tv,
} from 'lucide-react';

interface ReplayModalProps {
  isOpen: boolean;
  onClose: () => void;
  run: RunRecord;
  onPlayChallenge: () => void;
}

export const ReplayModal: React.FC<ReplayModalProps> = ({
  isOpen,
  onClose,
  run,
  onPlayChallenge,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<StackEngine | null>(null);

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1); // 1x, 2x, 4x
  const [isFinished, setIsFinished] = useState<boolean>(false);

  // If run doesn't have explicit replaySteps, generate realistic steps based on run stats!
  const steps: ReplayStep[] = run.replaySteps && run.replaySteps.length > 0
    ? run.replaySteps
    : generateSimulatedReplay(run);

  useEffect(() => {
    if (!isOpen || !mountRef.current) return;

    const engine = new StackEngine(run.theme || 'magma');
    engineRef.current = engine;

    engine.init(
      mountRef.current,
      () => {},
      () => {}
    );
    engine.prepareForReplay();

    setCurrentStepIndex(0);
    setIsPlaying(true);
    setIsFinished(false);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [isOpen, run]);

  // Step-by-step playback timer
  useEffect(() => {
    if (!isOpen || !isPlaying || isFinished || steps.length === 0) return;

    const intervalMs = Math.max(120, 650 / playbackSpeed);

    const timer = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev >= steps.length) {
          setIsFinished(true);
          setIsPlaying(false);
          return prev;
        }

        const step = steps[prev];
        engineRef.current?.placeReplayStep(step);

        if (prev + 1 >= steps.length) {
          setIsFinished(true);
          setIsPlaying(false);
        }

        return prev + 1;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isOpen, isPlaying, isFinished, playbackSpeed, steps]);

  if (!isOpen) return null;

  const handleRestartReplay = () => {
    sound.playClick();
    engineRef.current?.prepareForReplay();
    setCurrentStepIndex(0);
    setIsFinished(false);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    sound.playClick();
    if (isFinished) {
      handleRestartReplay();
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleCycleSpeed = () => {
    sound.playClick();
    setPlaybackSpeed((prev) => (prev === 1 ? 2 : prev === 2 ? 4 : 1));
  };

  const currentStep = steps[Math.min(currentStepIndex, steps.length - 1)];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="panel-notched-lg relative max-w-4xl w-full border-2 border-orange-500 bg-slate-900 p-4 sm:p-6 shadow-hard-amber flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-orange-950">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center border-2 border-orange-500 bg-orange-600/20 text-orange-400 shadow-hard">
              <Tv className="h-5 w-5 text-orange-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-black text-white text-outline-sm">
                  REPLAY THEATER
                </h2>
                <span className="border border-amber-400 bg-amber-500/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300 uppercase">
                  SIMULATION
                </span>
              </div>
              <p className="font-mono text-xs text-orange-300/80">
                Architect: <strong className="text-white">{run.playerName}</strong> • Final Floor:{' '}
                <strong className="text-amber-400">{run.height}</strong> • Score:{' '}
                <strong className="text-amber-300">{run.score} PTS</strong>
              </p>
            </div>
          </div>

          <button
            data-nav="btn-close-replay"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center border border-slate-700 bg-slate-800 text-slate-400 hover:border-orange-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3D Replay Viewport */}
        <div className="relative mt-3 h-[380px] sm:h-[450px] w-full overflow-hidden border-2 border-orange-950 bg-slate-950 rounded shadow-inner">
          <div ref={mountRef} className="absolute inset-0 h-full w-full" />

          {/* Replay HUD Overlay */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 flex justify-between">
            <div className="border border-orange-500/50 bg-slate-950/80 px-3 py-1 font-mono text-xs font-bold text-orange-300 shadow-hard">
              FLOOR: {currentStepIndex} / {steps.length}
            </div>

            {currentStep && (
              <div className="flex items-center gap-2">
                {currentStep.isPerfect && (
                  <span className="border border-cyan-400 bg-cyan-950/90 px-2 py-0.5 font-mono text-xs font-bold text-cyan-300 animate-pulse">
                    ⭐ PERFECT HIT
                  </span>
                )}
                {currentStep.combo > 1 && (
                  <span className="border border-amber-400 bg-amber-950/90 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                    🔥 x{currentStep.combo}
                  </span>
                )}
              </div>
            )}

            <div className="border border-amber-500/50 bg-slate-950/80 px-3 py-1 font-display text-sm font-bold text-amber-300 shadow-hard">
              SCORE: {currentStep?.score || 0}
            </div>
          </div>
        </div>

        {/* Replay Timeline Controls Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-orange-950 pt-3">
          <div className="flex items-center gap-2">
            <button
              data-nav="btn-toggle-replay-play"
              onClick={handleTogglePlay}
              className="btn-skew border-2 border-amber-400 bg-amber-400 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow-hard-amber hover:bg-amber-300 uppercase flex items-center gap-1.5"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{isPlaying ? 'Pause' : isFinished ? 'Watch Again' : 'Play'}</span>
            </button>

            <button
              data-nav="btn-restart-replay"
              onClick={handleRestartReplay}
              className="border border-slate-700 bg-slate-800 hover:border-orange-500 px-3 py-2 font-mono text-xs text-slate-300 flex items-center gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>

            <button
              data-nav="btn-cycle-speed"
              onClick={handleCycleSpeed}
              className="border border-slate-700 bg-slate-800 hover:border-amber-400 px-3 py-2 font-mono text-xs font-bold text-amber-300 flex items-center gap-1"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>{playbackSpeed}x Speed</span>
            </button>
          </div>

          {/* Challenge CTA */}
          <button
            data-nav="btn-accept-challenge"
            onClick={() => {
              sound.playClick();
              onClose();
              onPlayChallenge();
            }}
            className="btn-skew border-2 border-orange-500 bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-black text-slate-950 shadow-hard-amber hover:opacity-95 uppercase flex items-center gap-1.5"
          >
            <Flame className="h-4 w-4 fill-slate-950" />
            <span>Challenge This Record Now!</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// Generates simulated step data if historic run didn't store granular steps
function generateSimulatedReplay(run: RunRecord): ReplayStep[] {
  const steps: ReplayStep[] = [];
  let currentWidth = 3.0;
  let currentDepth = 3.0;
  let currentX = 0;
  let currentZ = 0;
  let score = 0;
  let combo = 0;

  for (let floor = 1; floor <= run.height; floor++) {
    const axis = floor % 2 === 1 ? 'x' : 'z';
    const isPerfect = Math.random() < run.accuracy / 100;

    if (isPerfect) {
      combo += 1;
      score += 100 + combo * 40;
    } else {
      combo = 0;
      score += 70;
      const slice = 0.08 + Math.random() * 0.18;
      if (axis === 'x') {
        currentWidth = Math.max(0.6, currentWidth - slice);
        currentX += (Math.random() - 0.5) * 0.2;
      } else {
        currentDepth = Math.max(0.6, currentDepth - slice);
        currentZ += (Math.random() - 0.5) * 0.2;
      }
    }

    steps.push({
      floor,
      axis,
      x: currentX,
      y: 0.275 + floor * 0.55,
      z: currentZ,
      width: currentWidth,
      depth: currentDepth,
      isPerfect,
      score,
      combo,
    });
  }

  return steps;
}
