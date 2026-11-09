import { PlayerProfile } from '../types/game';
import { loadProfile, saveProfile } from './storage';

export interface ManusUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  token: string;
  provider: 'manus';
}

export function getCurrentUser(): PlayerProfile {
  return loadProfile();
}

export async function loginWithManus(customName?: string): Promise<PlayerProfile> {
  const current = loadProfile();
  const userName = customName || (current.displayName.startsWith('ForgeRunner_') ? 'ForgeMaster' : current.displayName);
  const email = `${userName.toLowerCase().replace(/[^a-z0-9]/g, '')}@manus.network`;
  
  const updated: PlayerProfile = {
    ...current,
    displayName: userName,
    isGuest: false,
    oauthProvider: 'manus',
    email,
    avatar: current.avatar || '👑',
    lastActive: Date.now(),
  };

  saveProfile(updated);
  return updated;
}

export function logoutToGuest(): PlayerProfile {
  const current = loadProfile();
  const updated: PlayerProfile = {
    ...current,
    isGuest: true,
    oauthProvider: null,
    email: undefined,
    lastActive: Date.now(),
  };

  saveProfile(updated);
  return updated;
}
