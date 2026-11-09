import {
  PlayerProfile,
  PlayerStats,
  RunRecord,
  LeaderboardEntry,
  LeaderboardPeriod,
  AudioSettings,
} from '../types/game';

const PROFILE_KEY = 'stackforge_profile';
const STATS_KEY = 'stackforge_stats';
const RUNS_KEY = 'stackforge_runs';
const AUDIO_KEY = 'stackforge_audio';
const LEADERBOARD_KEY = 'stackforge_leaderboard_custom';

const DEFAULT_AVATARS = ['🔥', '⚡', '👑', '⚔️', '🛡️', '💎', '🐉', '☄️', '🔮', '🚀'];

export function getDefaultProfile(): PlayerProfile {
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  return {
    id: `guest_${Date.now()}`,
    displayName: `ForgeRunner_${randomSuffix}`,
    avatar: '🔷',
    isGuest: true,
    oauthProvider: null,
    createdAt: Date.now(),
    lastActive: Date.now(),
  };
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to load profile:', e);
  }
  const defaultProf = getDefaultProfile();
  saveProfile(defaultProf);
  return defaultProf;
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    profile.lastActive = Date.now();
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save profile:', e);
  }
}

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to load stats:', e);
  }
  return {
    bestHeight: 0,
    bestScore: 0,
    totalGames: 0,
    totalBlocksStacked: 0,
    totalPerfectDrops: 0,
    highestCombo: 0,
  };
}

export function saveStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (e) {
    console.error('Failed to save stats:', e);
  }
}

export function loadRecentRuns(): RunRecord[] {
  try {
    const raw = localStorage.getItem(RUNS_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to load runs:', e);
  }
  return [];
}

export function recordRun(run: RunRecord): PlayerStats {
  const runs = loadRecentRuns();
  runs.unshift(run);
  if (runs.length > 30) runs.pop();
  try {
    localStorage.setItem(RUNS_KEY, JSON.stringify(runs));
  } catch (e) {
    console.error('Failed to save runs:', e);
  }

  const stats = loadStats();
  stats.totalGames += 1;
  stats.totalBlocksStacked += run.totalDrops;
  stats.totalPerfectDrops += run.perfectDrops;
  if (run.height > stats.bestHeight) stats.bestHeight = run.height;
  if (run.score > stats.bestScore) stats.bestScore = run.score;
  if (run.maxCombo > stats.highestCombo) stats.highestCombo = run.maxCombo;
  stats.lastRun = run;

  saveStats(stats);
  return stats;
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        soundEnabled: parsed.soundEnabled ?? true,
        musicEnabled: parsed.musicEnabled ?? true,
        sfxVolume: parsed.sfxVolume ?? 0.85,
        musicVolume: parsed.musicVolume ?? 0.75,
        volume: parsed.volume ?? 0.85,
      };
    }
  } catch (e) {
    console.error('Failed to load audio settings:', e);
  }
  return {
    soundEnabled: true,
    musicEnabled: true,
    sfxVolume: 0.85,
    musicVolume: 0.75,
    volume: 0.85,
  };
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save audio settings:', e);
  }
}

// Curated fair-play contenders for high scores across Daily, Weekly, Monthly
const SEED_PLAYERS = [
  { name: 'ApexZenith', avatar: '👑', verified: true },
  { name: 'AeroShift', avatar: '🚀', verified: true },
  { name: 'PrismVector', avatar: '💎', verified: true },
  { name: 'QuantumForge', avatar: '🔮', verified: false },
  { name: 'SkyArchitect', avatar: '⚡', verified: true },
  { name: 'PulseNova', avatar: '🔶', verified: false },
  { name: 'BlockMaster_99', avatar: '🛡️', verified: true },
  { name: 'VortexMason', avatar: '🔷', verified: false },
  { name: 'ChronoStacker', avatar: '⚡', verified: true },
  { name: 'EchoNomad', avatar: '💎', verified: false },
  { name: 'ZeroGravity', avatar: '🔮', verified: true },
  { name: 'HyperLoom', avatar: '🚀', verified: false },
];

export function getLeaderboard(period: LeaderboardPeriod): LeaderboardEntry[] {
  const profile = loadProfile();
  const stats = loadStats();

  // Multipliers based on period
  let periodBaseScore = 3200;
  let periodStep = 240;
  let dateLabel = 'Today';

  if (period === 'weekly') {
    periodBaseScore = 4600;
    periodStep = 310;
    dateLabel = 'This Week';
  } else if (period === 'monthly') {
    periodBaseScore = 6100;
    periodStep = 420;
    dateLabel = 'This Month';
  }

  // Generate seed board
  const entries: LeaderboardEntry[] = SEED_PLAYERS.map((p, idx) => {
    const score = Math.max(800, periodBaseScore - idx * periodStep + ((idx * 73) % 180));
    const height = Math.floor(score / 95) + 12;
    const perfectDrops = Math.floor(height * 0.42);
    return {
      id: `bot_${period}_${idx}`,
      rank: 0, // calculated below
      playerName: p.name,
      avatar: p.avatar,
      score,
      height,
      perfectDrops,
      date: dateLabel,
      period,
      isGuest: !p.verified,
      verifiedAccount: p.verified,
    };
  });

  // If the player has a personal best score, inject or position them
  if (stats.bestScore > 0) {
    const playerEntry: LeaderboardEntry = {
      id: `player_${profile.id}`,
      rank: 0,
      playerName: profile.displayName || 'You',
      avatar: profile.avatar || '🔷',
      score: stats.bestScore,
      height: stats.bestHeight,
      perfectDrops: stats.totalPerfectDrops,
      date: dateLabel,
      period,
      isCurrentPlayer: true,
      isGuest: profile.isGuest,
      verifiedAccount: !profile.isGuest,
    };
    entries.push(playerEntry);
  }

  // Sort descending by score
  entries.sort((a, b) => b.score - a.score);

  // Assign ranks
  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export { DEFAULT_AVATARS };
