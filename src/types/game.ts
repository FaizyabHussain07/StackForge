export type ActiveTab = 'play' | 'dashboard' | 'profile';

export type LeaderboardPeriod = 'daily' | 'weekly' | 'monthly';

export interface PlayerProfile {
  id: string;
  displayName: string;
  avatar: string;
  isGuest: boolean;
  oauthProvider?: 'manus' | null;
  email?: string;
  createdAt: number;
  lastActive: number;
}

export interface RunRecord {
  id: string;
  timestamp: number;
  height: number;
  score: number;
  perfectDrops: number;
  totalDrops: number;
  maxCombo: number;
  accuracy: number;
  playerName: string;
  isGuest: boolean;
  unranked?: boolean;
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
}

export interface AudioSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  volume: number; // 0.0 - 1.0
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
