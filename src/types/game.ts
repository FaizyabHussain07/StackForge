export type ActiveTab = 'play' | 'dashboard' | 'profile';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'monthly';

export type GameTheme = 'magma' | 'dollar' | 'cyberpunk' | 'celestial';

export interface ThemeConfig {
  id: GameTheme;
  name: string;
  icon: string;
  description: string;
  bgHex: number;
  fogHex: number;
  plinthColor: number;
  conduitColor: number;
  conduitEmissive: number;
  keyLightColor: number;
  fillLightColor: number;
  rimLightColor: number;
  particleColors: number[];
  accentCss: string;
  badgeCss: string;
}

export interface ReplayStep {
  floor: number;
  axis: 'x' | 'z';
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  isPerfect: boolean;
  score: number;
  combo: number;
}

export interface PlayerProfile {
  id: string;
  displayName: string;
  avatar: string;
  isGuest: boolean;
  oauthProvider?: 'manus' | 'google' | null;
  email?: string;
  preferredTheme?: GameTheme;
  createdAt: number;
  lastActive: number;
}

export interface RunRecord {
  id: string;
  userId?: string;
  timestamp: number;
  height: number;
  score: number;
  perfectDrops: number;
  totalDrops: number;
  maxCombo: number;
  accuracy: number;
  playerName: string;
  avatar?: string;
  theme?: GameTheme;
  isGuest: boolean;
  unranked?: boolean;
  replaySteps?: ReplayStep[];
}

export interface PlayerStats {
  bestHeight: number;
  bestScore: number;
  totalGames: number;
  totalBlocksStacked: number;
  totalPerfectDrops: number;
  highestCombo: number;
  lastRun?: RunRecord;
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  playerName: string;
  avatar: string;
  score: number;
  height: number;
  perfectDrops: number;
  date: string;
  period: LeaderboardPeriod;
  isCurrentPlayer?: boolean;
  isGuest: boolean;
  verifiedAccount?: boolean;
  runId?: string;
  replaySteps?: ReplayStep[];
  theme?: GameTheme;
}

export interface AudioSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  sfxEnabled?: boolean;
  sfxVolume: number; // 0.0 - 1.0
  musicVolume: number; // 0.0 - 1.0
  volume: number; // master 0.0 - 1.0
}

export interface StackingBlock {
  id: number;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  isBase?: boolean;
}

export interface SlicedDebris {
  id: number;
  x: number;
  y: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  color: string;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  vRotZ: number;
  opacity: number;
}
