import React, { useState } from 'react';
import {
  PlayerProfile,
  PlayerStats,
  RunRecord,
  LeaderboardPeriod,
  LeaderboardEntry,
} from '../types/game';
import { getLeaderboard, loadRecentRuns } from '../services/storage';
import { sound } from '../services/audio';
import {
  Trophy,
  Medal,
  Flame,
  Zap,
  TrendingUp,
  History,
  Calendar,
  Clock,
  Layers,
  Award,
  ShieldCheck,
  AlertCircle,
  Play,
  Crosshair,
} from 'lucide-react';

interface DashboardScreenProps {
  profile: PlayerProfile;
  stats: PlayerStats;
  onPlayNow: () => void;
  onOpenAuth: () => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  profile,
  stats,
  onPlayNow,
  onOpenAuth,
}) => {
  const [period, setPeriod] = useState<LeaderboardPeriod>('daily');
  const recentRuns: RunRecord[] = loadRecentRuns();
  const leaderboard: LeaderboardEntry[] = getLeaderboard(period);

  const handlePeriodChange = (p: LeaderboardPeriod) => {
    sound.playClick();
    setPeriod(p);
  };

  // Calculate architect rank title based on best height
  const getRankTier = (bestHeight: number) => {
    if (bestHeight >= 50) return { title: 'Celestial Architect', color: 'text-amber-400', badge: 'RANK IV' };
    if (bestHeight >= 30) return { title: 'Sky Titan', color: 'text-fuchsia-400', badge: 'RANK III' };
    if (bestHeight >= 15) return { title: 'Tower Mason', color: 'text-cyan-400', badge: 'RANK II' };
    return { title: 'Novice Builder', color: 'text-slate-400', badge: 'RANK I' };
  };

  const rankTier = getRankTier(stats.bestHeight);
  const topThree = leaderboard.slice(0, 3);
  const remaining = leaderboard.slice(3);

  // Find player entry in board
  const playerRankEntry = leaderboard.find((e) => e.isCurrentPlayer);

  return (
    <div className="relative min-h-[calc(100vh-61px)] w-full overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* TOP BANNER: Player career summary */}
        <div className="panel-notched-lg relative border-2 border-slate-800 bg-slate-900/90 p-5 sm:p-7 shadow-hard">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center border-2 border-amber-400 bg-amber-500/10 text-3xl shadow-hard-amber">
                {profile.avatar || '🔷'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-black text-white text-outline-sm">
                    {profile.displayName}
                  </h1>
                  {profile.isGuest ? (
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-400 uppercase">
                      Guest Mode
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-300 uppercase">
                      <ShieldCheck className="h-3 w-3" />
                      Manus Synced
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-3">
                  <span className={`font-mono text-xs font-bold ${rankTier.color}`}>
                    {rankTier.title}
                  </span>
                  <span className="border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                    {rankTier.badge}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Play CTA */}
            <div className="flex items-center gap-3">
              {profile.isGuest && (
                <button
                  data-nav="btn-auth-upsell"
                  onClick={onOpenAuth}
                  className="btn-skew border-2 border-cyan-500/60 bg-cyan-950/40 px-4 py-2.5 font-display text-xs font-bold tracking-wider text-cyan-300 shadow-hard hover:bg-cyan-900/40 uppercase"
                >
                  <div>Connect Manus OAuth</div>
                </button>
              )}
              <button
                data-nav="btn-dashboard-play"
                onClick={() => {
                  sound.playClick();
                  onPlayNow();
                }}
                className="btn-skew border-2 border-amber-400 bg-amber-400 px-6 py-2.5 font-display text-sm font-black tracking-wider text-slate-950 shadow-hard-amber hover:bg-amber-300 uppercase"
              >
                <div className="flex items-center gap-2">
                  <Play className="h-4 w-4 fill-slate-950" />
                  <span>Stack Now</span>
                </div>
              </button>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-800 pt-5">
            <div className="border border-slate-800 bg-slate-950/60 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                Best Height
              </span>
              <div className="mt-1 font-display text-2xl font-black text-amber-400">
                {stats.bestHeight} <span className="text-xs text-slate-400">Floors</span>
              </div>
            </div>

            <div className="border border-slate-800 bg-slate-950/60 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                Best Score
              </span>
              <div className="mt-1 font-display text-2xl font-black text-white">
                {stats.bestScore} <span className="text-xs text-slate-400">PTS</span>
              </div>
            </div>

            <div className="border border-slate-800 bg-slate-950/60 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                Total Perfect Drops
              </span>
              <div className="mt-1 font-display text-2xl font-black text-cyan-400">
                {stats.totalPerfectDrops}
              </div>
            </div>

            <div className="border border-slate-800 bg-slate-950/60 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-slate-400 uppercase">
                Highest Combo
              </span>
              <div className="mt-1 font-display text-2xl font-black text-rose-400">
                x{stats.highestCombo}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION: LEADERBOARDS */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black tracking-wider text-white text-outline-sm flex items-center gap-2">
                <Trophy className="h-6 w-6 text-amber-400" />
                <span>FAIR-PLAY LEADERBOARD</span>
              </h2>
              <p className="font-mono text-xs text-slate-400">
                Live rankings across competitive stacking periods
              </p>
            </div>

            {/* Daily / Weekly / Monthly Switcher */}
            <div className="flex items-center gap-1.5 border-2 border-slate-800 bg-slate-900 p-1">
              <button
                data-nav="tab-period-daily"
                onClick={() => handlePeriodChange('daily')}
                className={`tab-notched px-3 py-1 font-display text-xs font-bold uppercase transition-all ${
                  period === 'daily'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Daily
              </button>
              <button
                data-nav="tab-period-weekly"
                onClick={() => handlePeriodChange('weekly')}
                className={`tab-notched px-3 py-1 font-display text-xs font-bold uppercase transition-all ${
                  period === 'weekly'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Weekly
              </button>
              <button
                data-nav="tab-period-monthly"
                onClick={() => handlePeriodChange('monthly')}
                className={`tab-notched px-3 py-1 font-display text-xs font-bold uppercase transition-all ${
                  period === 'monthly'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>

          {/* Mandatory product scope disclaimer */}
          <div className="flex items-start gap-3 border-2 border-amber-500/40 bg-amber-950/20 p-3.5 shadow-hard">
            <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="font-mono text-xs text-amber-200/90 leading-relaxed">
              <strong className="text-amber-300">Fair-play notice:</strong> The current backend board
              is a casual client-reported board; period views are a product-facing filter until
              period-specific server boards are configured. Top-three status explains eligibility only.
              No cash or prize is promised until an owner supplies reward rules and fulfillment
              infrastructure.
            </div>
          </div>

          {/* TOP 3 PODIUM */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {topThree.map((entry, idx) => {
              const medalColors = [
                { border: 'border-amber-400', bg: 'bg-amber-500/10', title: '1ST PLACE', color: 'text-amber-400' },
                { border: 'border-slate-300', bg: 'bg-slate-500/10', title: '2ND PLACE', color: 'text-slate-300' },
                { border: 'border-amber-700', bg: 'bg-amber-800/10', title: '3RD PLACE', color: 'text-amber-600' },
              ];
              const conf = medalColors[idx] || medalColors[0];

              return (
                <div
                  key={entry.id}
                  className={`panel-notched relative border-2 ${conf.border} ${conf.bg} p-4 shadow-hard`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-mono text-xs font-black ${conf.color} uppercase`}>
                      {conf.title}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{entry.date}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center border-2 border-slate-700 bg-slate-900 text-2xl">
                      {entry.avatar}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 font-display text-lg font-bold text-white">
                        <span>{entry.playerName}</span>
                        {entry.verifiedAccount && (
                          <ShieldCheck className="h-4 w-4 text-cyan-400" />
                        )}
                      </div>
                      <div className="font-mono text-xs text-slate-400">
                        {entry.height} Floors Reached
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3">
                    <span className="font-mono text-xs text-slate-400">Score:</span>
                    <span className="font-display text-xl font-black text-amber-400">
                      {entry.score} PTS
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* PLAYER STANDING HIGHLIGHT (If outside top 3) */}
          {playerRankEntry && playerRankEntry.rank > 3 && (
            <div className="border-2 border-cyan-400 bg-cyan-950/30 p-3 shadow-hard-cyan flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-black text-cyan-300">
                  RANK #{playerRankEntry.rank}
                </span>
                <span className="text-xl">{playerRankEntry.avatar}</span>
                <span className="font-display text-sm font-bold text-white">
                  {playerRankEntry.playerName} (Your Standing)
                </span>
              </div>
              <div className="font-display text-lg font-black text-amber-400">
                {playerRankEntry.score} PTS
              </div>
            </div>
          )}

          {/* FULL LEADERBOARD TABLE */}
          <div className="border-2 border-slate-800 bg-slate-900/90 shadow-hard overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b-2 border-slate-800 bg-slate-950/80 text-slate-400 uppercase">
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Architect</th>
                  <th className="py-3 px-4">Height</th>
                  <th className="py-3 px-4">Perfects</th>
                  <th className="py-3 px-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {remaining.map((entry) => (
                  <tr
                    key={entry.id}
                    className={`transition-colors ${
                      entry.isCurrentPlayer
                        ? 'bg-cyan-950/40 text-cyan-200 font-bold'
                        : 'hover:bg-slate-800/40 text-slate-300'
                    }`}
                  >
                    <td className="py-3 px-4 font-bold">#{entry.rank}</td>
                    <td className="py-3 px-4 flex items-center gap-2">
                      <span>{entry.avatar}</span>
                      <span className="font-sans font-semibold text-slate-200">
                        {entry.playerName}
                      </span>
                      {entry.isCurrentPlayer && (
                        <span className="rounded bg-cyan-500/20 px-1 text-[9px] text-cyan-300 uppercase">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">{entry.height} Floors</td>
                    <td className="py-3 px-4 text-cyan-400">{entry.perfectDrops}</td>
                    <td className="py-3 px-4 text-right font-display text-sm font-bold text-amber-400">
                      {entry.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION: RECENT RUNS HISTORY */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-black tracking-wider text-white text-outline-sm flex items-center gap-2">
              <History className="h-5 w-5 text-cyan-400" />
              <span>RECENT RUNS LOG</span>
            </h2>
            <span className="font-mono text-xs text-slate-400">
              Last {recentRuns.length} Sessions
            </span>
          </div>

          {recentRuns.length === 0 ? (
            <div className="border-2 border-dashed border-slate-800 p-8 text-center">
              <p className="font-mono text-xs text-slate-400">
                No runs recorded yet. Jump into the stacking arena to forge your first record!
              </p>
              <button
                data-nav="btn-first-run"
                onClick={() => {
                  sound.playClick();
                  onPlayNow();
                }}
                className="btn-skew mt-4 border-2 border-amber-400 bg-amber-400 px-5 py-2 font-display text-xs font-bold text-slate-950 shadow-hard-amber uppercase"
              >
                <div>Start First Tower</div>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentRuns.slice(0, 6).map((run) => (
                <div
                  key={run.id}
                  className="border-2 border-slate-800 bg-slate-900/80 p-3.5 shadow-hard"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>{new Date(run.timestamp).toLocaleDateString()}</span>
                    <span>{new Date(run.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  <div className="mt-2 flex items-baseline justify-between">
                    <div>
                      <span className="font-display text-2xl font-black text-white">
                        {run.height}
                      </span>
                      <span className="ml-1 font-mono text-[10px] text-amber-400">Floors</span>
                    </div>
                    <div className="font-display text-lg font-bold text-amber-400">
                      {run.score} <span className="font-mono text-xs text-slate-400">PTS</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-2 text-[10px] font-mono text-slate-400">
                    <span>
                      Accuracy: <strong className="text-emerald-400">{run.accuracy}%</strong>
                    </span>
                    <span>
                      Max Combo: <strong className="text-amber-400">x{run.maxCombo}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
