import React, { useEffect, useState } from 'react';
import {
  PlayerProfile,
  PlayerStats,
  RunRecord,
  LeaderboardEntry,
} from '../types/game';
import { subscribeToLiveLeaderboard, subscribeToPlayerRuns } from '../services/firestoreService';
import { sound } from '../services/audio';
import {
  Trophy,
  Flame,
  Zap,
  History,
  ShieldCheck,
  Play,
  Crown,
  Sparkles,
  Share2,
  Tv,
  Clock,
  Medal,
  Award,
} from 'lucide-react';

interface DashboardScreenProps {
  profile: PlayerProfile;
  stats: PlayerStats;
  onPlayNow: () => void;
  onOpenAuth: () => void;
  onWatchReplay: (run: RunRecord) => void;
  onShareRun: (run: RunRecord) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  profile,
  stats,
  onPlayNow,
  onOpenAuth,
  onWatchReplay,
  onShareRun,
}) => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [playerRuns, setPlayerRuns] = useState<RunRecord[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState<boolean>(true);

  // Subscribe to real-time Firestore Leaderboard
  useEffect(() => {
    setIsLoadingLeaderboard(true);
    const unsubscribe = subscribeToLiveLeaderboard(profile.id, (entries) => {
      setLeaderboard(entries);
      setIsLoadingLeaderboard(false);
    });

    return () => unsubscribe();
  }, [profile.id]);

  // Subscribe to real-time Player Runs from Firestore
  useEffect(() => {
    const unsubscribe = subscribeToPlayerRuns(profile.id, (runs) => {
      setPlayerRuns(runs);
    });

    return () => unsubscribe();
  }, [profile.id, stats]);

  // Player Rank Calculation
  const playerRankEntry = leaderboard.find((e) => e.isCurrentPlayer);
  const currentWinner = leaderboard.length > 0 ? leaderboard[0] : null;

  // Rank Tier based on best height
  const getRankTier = (bestHeight: number) => {
    if (bestHeight >= 50) return { title: 'Infernal Deity', color: 'text-amber-300', badge: 'TIER IV' };
    if (bestHeight >= 30) return { title: 'Forge Titan', color: 'text-orange-400', badge: 'TIER III' };
    if (bestHeight >= 15) return { title: 'Flame Mason', color: 'text-amber-500', badge: 'TIER II' };
    return { title: 'Spark Novice', color: 'text-slate-400', badge: 'TIER I' };
  };

  const rankTier = getRankTier(stats.bestHeight);
  const topThree = leaderboard.slice(0, 3);
  const remaining = leaderboard.slice(3);

  return (
    <div className="relative min-h-[calc(100vh-61px)] w-full overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* TOP BANNER: Player career summary & live rank */}
        <div className="panel-notched-lg relative border-2 border-orange-600/80 bg-gradient-to-r from-slate-900 via-orange-950/30 to-slate-900 p-5 sm:p-7 shadow-hard-amber">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative flex h-16 w-16 items-center justify-center border-2 border-orange-500 bg-orange-600/20 text-3xl shadow-hard-amber">
                {profile.avatar || '🔥'}
                {playerRankEntry?.rank === 1 && (
                  <Crown className="absolute -top-3.5 -right-3 h-7 w-7 text-amber-400 fill-amber-400 animate-bounce" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-black text-white text-outline-sm">
                    {profile.displayName}
                  </h1>
                  {profile.isGuest ? (
                    <span className="rounded bg-orange-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-orange-400 uppercase">
                      Guest
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300 uppercase">
                      <ShieldCheck className="h-3 w-3" />
                      Google Verified
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-3">
                  <span className={`font-mono text-xs font-bold ${rankTier.color}`}>
                    {rankTier.title}
                  </span>
                  <span className="border border-orange-900/80 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-orange-300">
                    {rankTier.badge}
                  </span>
                  {playerRankEntry && (
                    <span className="border border-amber-500/50 bg-amber-950/60 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                      LIVE RANK #{playerRankEntry.rank}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3">
              {stats.lastRun && (
                <button
                  data-nav="btn-share-best-dashboard"
                  onClick={() => onShareRun(stats.lastRun!)}
                  className="btn-skew border-2 border-amber-400 bg-slate-900 px-4 py-2.5 font-display text-xs font-black tracking-wider text-amber-300 shadow-hard hover:bg-slate-800 uppercase flex items-center gap-1.5"
                >
                  <Share2 className="h-4 w-4 text-amber-400" />
                  <span>Share Victory Card</span>
                </button>
              )}

              {profile.isGuest && (
                <button
                  data-nav="btn-auth-upsell"
                  onClick={onOpenAuth}
                  className="btn-skew border-2 border-amber-500/60 bg-amber-950/40 px-4 py-2.5 font-display text-xs font-bold tracking-wider text-amber-300 shadow-hard hover:bg-amber-900/40 uppercase"
                >
                  <div>Connect Google</div>
                </button>
              )}
              <button
                data-nav="btn-dashboard-play"
                onClick={() => {
                  sound.playClick();
                  onPlayNow();
                }}
                className="btn-skew border-2 border-orange-500 bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-2.5 font-display text-sm font-black tracking-wider text-slate-950 shadow-hard-amber hover:opacity-95 uppercase"
              >
                <div className="flex items-center gap-2">
                  <Play className="h-4 w-4 fill-slate-950" />
                  <span>Enter Stacking Arena</span>
                </div>
              </button>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-orange-950/80 pt-5">
            <div className="border border-orange-950 bg-slate-950/70 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-orange-400 uppercase">
                Best Tower Floor
              </span>
              <div className="mt-1 font-display text-2xl font-black text-amber-300">
                {stats.bestHeight} <span className="text-xs text-slate-400">Floors</span>
              </div>
            </div>

            <div className="border border-orange-950 bg-slate-950/70 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-orange-400 uppercase">
                Highest Score
              </span>
              <div className="mt-1 font-display text-2xl font-black text-white">
                {stats.bestScore} <span className="text-xs text-slate-400">PTS</span>
              </div>
            </div>

            <div className="border border-orange-950 bg-slate-950/70 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-orange-400 uppercase">
                Total Perfect Drops
              </span>
              <div className="mt-1 font-display text-2xl font-black text-amber-400">
                {stats.totalPerfectDrops}
              </div>
            </div>

            <div className="border border-orange-950 bg-slate-950/70 p-3 shadow-hard">
              <span className="font-mono text-[10px] font-bold text-orange-400 uppercase">
                Highest Combo
              </span>
              <div className="mt-1 font-display text-2xl font-black text-rose-400">
                x{stats.highestCombo}
              </div>
            </div>
          </div>
        </div>

        {/* GAMIFIED SEASON LEAGUE ROADMAP (Replaced boring disclaimer notice!) */}
        <div className="panel-notched border-2 border-amber-500/60 bg-gradient-to-r from-amber-950/40 via-orange-950/30 to-slate-950 p-4 sm:p-5 shadow-hard-amber">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center border-2 border-amber-400 bg-amber-500/20 text-2xl shadow-hard-amber">
                🏆
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-base sm:text-lg font-black text-white text-outline-sm">
                    SEASON 1: FORGE CHAMPIONSHIP LEAGUE
                  </span>
                  <span className="bg-amber-400 text-slate-950 px-1.5 py-0.2 font-mono text-[9px] font-black uppercase">
                    ACTIVE
                  </span>
                </div>
                <p className="font-mono text-xs text-amber-200/80">
                  Stack to top rank to earn exclusive Master Tier Badges & Hall of Fame supremacy!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono text-amber-300/90 border-t sm:border-t-0 sm:border-l border-amber-500/30 pt-2 sm:pt-0 sm:pl-4">
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-amber-400" />
                <span>Daily Arena Reset: <strong>Tonight 00:00 UTC</strong></span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-amber-500/20 font-mono text-xs">
            <div className="flex items-center gap-2 bg-slate-950/60 p-2 border border-amber-500/30">
              <span className="text-lg">🥇</span>
              <div>
                <div className="font-bold text-amber-300">#1 Winner Crown</div>
                <div className="text-[10px] text-slate-400">Grandmaster Halo & Spotlight</div>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-950/60 p-2 border border-slate-500/30">
              <span className="text-lg">🥈</span>
              <div>
                <div className="font-bold text-slate-200">#2 & #3 Podium Glory</div>
                <div className="text-[10px] text-slate-400">Silver & Bronze Flame Seals</div>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-950/60 p-2 border border-orange-500/30">
              <span className="text-lg">🏅</span>
              <div>
                <div className="font-bold text-orange-300">Top 10 Architects</div>
                <div className="text-[10px] text-slate-400">Season Pass Elite Standing</div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION: LIVE FIRESTORE LEADERBOARD */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-outline-sm flex items-center gap-2">
                <Trophy className="h-6 w-6 text-amber-400" />
                <span>LIVE FORGE LEADERBOARD</span>
              </h2>
              <p className="font-mono text-xs text-slate-400">
                Real-time Firebase Firestore database ranking of all active architects
              </p>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs text-orange-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping inline-block" />
              <span>Real-Time Sync Active</span>
            </div>
          </div>

          {/* SPOTLIGHT: CURRENT #1 WINNER BANNER */}
          {currentWinner && (
            <div className="panel-notched relative border-2 border-amber-400 bg-gradient-to-r from-amber-950/60 via-orange-950/40 to-slate-900 p-4 sm:p-5 shadow-hard-amber">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative flex h-14 w-14 items-center justify-center border-2 border-amber-400 bg-amber-500/20 text-3xl shadow-hard-amber">
                    <Crown className="absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-6 text-amber-300 fill-amber-300 animate-bounce" />
                    <span>{currentWinner.avatar}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="border border-amber-400 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-black text-amber-300 uppercase">
                        👑 CURRENT #1 CHAMPION
                      </span>
                      {currentWinner.isCurrentPlayer && (
                        <span className="bg-orange-500 text-slate-950 px-1.5 py-0.5 font-mono text-[9px] font-black uppercase">
                          YOU ARE #1!
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-display text-xl sm:text-2xl font-black text-white">
                      {currentWinner.playerName}
                    </div>
                    <div className="font-mono text-xs text-orange-200/70">
                      Tower Height: {currentWinner.height} Floors | Perfect Drops: {currentWinner.perfectDrops}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col sm:items-end items-center justify-between gap-2">
                  <div className="font-display text-3xl font-black text-amber-300 text-outline">
                    {currentWinner.score} PTS
                  </div>
                  <button
                    data-nav="btn-watch-winner-replay"
                    onClick={() =>
                      onWatchReplay({
                        id: currentWinner.id,
                        playerName: currentWinner.playerName,
                        height: currentWinner.height,
                        score: currentWinner.score,
                        perfectDrops: currentWinner.perfectDrops,
                        totalDrops: currentWinner.height,
                        maxCombo: 5,
                        accuracy: 90,
                        isGuest: currentWinner.isGuest,
                        timestamp: Date.now(),
                      })
                    }
                    className="btn-skew border border-amber-400 bg-amber-400/20 hover:bg-amber-400 hover:text-slate-950 text-amber-300 px-3 py-1 font-display text-xs font-bold uppercase flex items-center gap-1 transition-all"
                  >
                    <Tv className="h-3.5 w-3.5" />
                    <span>Watch Replay</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TOP 3 PODIUM */}
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {topThree.map((entry, idx) => {
                const podiumThemes = [
                  { border: 'border-amber-400', bg: 'bg-amber-950/30', title: '🥇 1ST PLACE WINNER', color: 'text-amber-300' },
                  { border: 'border-slate-300', bg: 'bg-slate-900/50', title: '🥈 2ND PLACE CONTENDER', color: 'text-slate-300' },
                  { border: 'border-orange-600', bg: 'bg-orange-950/20', title: '🥉 3RD PLACE CONTENDER', color: 'text-orange-400' },
                ];
                const conf = podiumThemes[idx] || podiumThemes[0];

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
                      <div className="flex h-12 w-12 items-center justify-center border-2 border-slate-700 bg-slate-950 text-2xl shadow-hard">
                        {entry.avatar}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 font-display text-lg font-bold text-white">
                          <span>{entry.playerName}</span>
                          {entry.verifiedAccount && (
                            <ShieldCheck className="h-4 w-4 text-amber-400" />
                          )}
                        </div>
                        <div className="font-mono text-xs text-orange-200/70">
                          {entry.height} Floors
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
                      <span className="font-display text-xl font-black text-amber-300">
                        {entry.score} PTS
                      </span>
                      <button
                        data-nav={`btn-podium-replay-${idx}`}
                        onClick={() =>
                          onWatchReplay({
                            id: entry.id,
                            playerName: entry.playerName,
                            height: entry.height,
                            score: entry.score,
                            perfectDrops: entry.perfectDrops,
                            totalDrops: entry.height,
                            maxCombo: 4,
                            accuracy: 85,
                            isGuest: entry.isGuest,
                            timestamp: Date.now(),
                          })
                        }
                        className="text-xs font-mono text-amber-400 hover:text-white flex items-center gap-1"
                      >
                        <Tv className="h-3 w-3" />
                        <span>Replay</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* EMPTY LEADERBOARD STATE */}
          {leaderboard.length === 0 && !isLoadingLeaderboard && (
            <div className="border-2 border-dashed border-orange-800/80 p-8 text-center bg-slate-900/50">
              <Flame className="mx-auto h-10 w-10 text-orange-400 mb-2" />
              <h3 className="font-display text-lg font-bold text-white">
                NO SCORES RECORDED IN FIRESTORE YET
              </h3>
              <p className="mt-1 font-mono text-xs text-slate-400 max-w-md mx-auto">
                Be the very first player to stack a tower! Your score will instantly be immortalized
                as #1 Champion on the live global leaderboard.
              </p>
              <button
                data-nav="btn-claim-first-place"
                onClick={() => {
                  sound.playClick();
                  onPlayNow();
                }}
                className="btn-skew mt-4 border-2 border-orange-400 bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-black text-slate-950 shadow-hard-amber uppercase"
              >
                <div>Claim #1 Rank Now</div>
              </button>
            </div>
          )}

          {/* REMAINING LEADERBOARD TABLE */}
          {remaining.length > 0 && (
            <div className="border-2 border-orange-950 bg-slate-900/90 shadow-hard overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b-2 border-orange-950 bg-slate-950 text-orange-400 uppercase">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Architect</th>
                    <th className="py-3 px-4">Height</th>
                    <th className="py-3 px-4">Perfects</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4 text-right">Replay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-orange-950/40">
                  {remaining.map((entry) => (
                    <tr
                      key={entry.id}
                      className={`transition-colors ${
                        entry.isCurrentPlayer
                          ? 'bg-orange-950/50 text-amber-200 font-bold border-l-4 border-amber-400'
                          : 'hover:bg-slate-800/40 text-slate-300'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-amber-400">#{entry.rank}</td>
                      <td className="py-3 px-4 flex items-center gap-2">
                        <span className="text-base">{entry.avatar}</span>
                        <span className="font-sans font-semibold text-slate-200">
                          {entry.playerName}
                        </span>
                        {entry.isCurrentPlayer && (
                          <span className="rounded bg-orange-500/30 px-1 text-[9px] text-amber-300 uppercase">
                            You
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">{entry.height} Floors</td>
                      <td className="py-3 px-4 text-amber-400">{entry.perfectDrops}</td>
                      <td className="py-3 px-4 font-display text-sm font-bold text-amber-300">
                        {entry.score}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          data-nav={`btn-table-replay-${entry.rank}`}
                          onClick={() =>
                            onWatchReplay({
                              id: entry.id,
                              playerName: entry.playerName,
                              height: entry.height,
                              score: entry.score,
                              perfectDrops: entry.perfectDrops,
                              totalDrops: entry.height,
                              maxCombo: 3,
                              accuracy: 80,
                              isGuest: entry.isGuest,
                              timestamp: Date.now(),
                            })
                          }
                          className="font-mono text-xs text-orange-400 hover:text-white"
                        >
                          Watch
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* SECTION: REAL FIRESTORE RECENT RUNS */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-black tracking-wider text-white text-outline-sm flex items-center gap-2">
              <History className="h-5 w-5 text-orange-400" />
              <span>YOUR FIRESTORE RUNS HISTORY</span>
            </h2>
            <span className="font-mono text-xs text-orange-300/80">
              {playerRuns.length} Sessions Logged
            </span>
          </div>

          {playerRuns.length === 0 ? (
            <div className="border-2 border-dashed border-orange-900/60 p-6 text-center bg-slate-900/40">
              <p className="font-mono text-xs text-slate-400">
                No runs recorded in your cloud log yet. Play a game to record your first session!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {playerRuns.slice(0, 6).map((run) => (
                <div
                  key={run.id}
                  className="border-2 border-orange-950 bg-slate-900/80 p-3.5 shadow-hard hover:border-orange-700/60 transition-colors"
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
                    <div className="font-display text-lg font-bold text-amber-300">
                      {run.score} <span className="font-mono text-xs text-slate-400">PTS</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-orange-950/80 pt-2 text-[10px] font-mono text-slate-400">
                    <span>
                      Accuracy: <strong className="text-emerald-400">{run.accuracy}%</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        data-nav={`btn-run-replay-${run.id}`}
                        onClick={() => onWatchReplay(run)}
                        className="text-amber-400 hover:text-white flex items-center gap-0.5"
                      >
                        <Tv className="h-3 w-3" />
                        <span>Replay</span>
                      </button>
                      <button
                        data-nav={`btn-run-share-${run.id}`}
                        onClick={() => onShareRun(run)}
                        className="text-orange-400 hover:text-white flex items-center gap-0.5"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Share</span>
                      </button>
                    </div>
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
