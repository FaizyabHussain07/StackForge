import {
  collection,
  doc,
  setDoc,
  getDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  where,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase';
import { PlayerProfile, PlayerStats, RunRecord, LeaderboardEntry } from '../types/game';
import { recordRun, loadRecentRuns, saveProfile, loadStats } from './storage';

const USERS_COLLECTION = 'users';
const LEADERBOARD_COLLECTION = 'leaderboard';
const RUNS_COLLECTION = 'runs';

/**
 * Loads or creates the User Profile in Firestore
 */
export async function getOrCreateUserProfile(
  uid: string,
  email?: string | null,
  isAnonymous: boolean = false
): Promise<PlayerProfile> {
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    const userDocRef = doc(db, USERS_COLLECTION, uid);
    const snap = await getDoc(userDocRef);

    if (snap.exists()) {
      const data = snap.data();
      const loaded: PlayerProfile = {
        id: uid,
        displayName: data.displayName || `Forge_${uid.slice(0, 5)}`,
        avatar: data.avatar || '🔥',
        isGuest: !!data.isAnonymous,
        email: data.email || undefined,
        oauthProvider: data.isAnonymous ? null : 'google',
        createdAt: data.createdAt ? new Date(data.createdAt).getTime() : Date.now(),
        lastActive: Date.now(),
      };
      saveProfile(loaded);
      return loaded;
    }

    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const initialName = `ForgeMaster_${randomSuffix}`;
    const initialAvatar = '🔥';

    const newProfile = {
      userId: uid,
      displayName: initialName,
      avatar: initialAvatar,
      isAnonymous,
      email: email || null,
      bestHeight: 0,
      bestScore: 0,
      totalGames: 0,
      totalBlocksStacked: 0,
      totalPerfectDrops: 0,
      highestCombo: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await setDoc(userDocRef, newProfile);

    const created: PlayerProfile = {
      id: uid,
      displayName: initialName,
      avatar: initialAvatar,
      isGuest: isAnonymous,
      email: email || undefined,
      oauthProvider: isAnonymous ? null : 'google',
      createdAt: Date.now(),
      lastActive: Date.now(),
    };
    saveProfile(created);
    return created;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Updates profile in Firestore (or local storage if in guest mode)
 */
export async function updateUserProfileInFirestore(profile: PlayerProfile): Promise<void> {
  saveProfile(profile);

  if (!auth.currentUser) {
    return;
  }

  const path = `${USERS_COLLECTION}/${auth.currentUser.uid}`;
  try {
    const userDocRef = doc(db, USERS_COLLECTION, auth.currentUser.uid);
    const snap = await getDoc(userDocRef);
    const existingData = snap.exists() ? snap.data() : {};

    await setDoc(
      userDocRef,
      {
        ...existingData,
        userId: auth.currentUser.uid,
        displayName: profile.displayName.slice(0, 32),
        avatar: profile.avatar.slice(0, 16),
        isAnonymous: false,
        email: profile.email || auth.currentUser.email || null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    // Also update leaderboard entry if exists
    const leaderDocRef = doc(db, LEADERBOARD_COLLECTION, auth.currentUser.uid);
    const leaderSnap = await getDoc(leaderDocRef);
    if (leaderSnap.exists()) {
      await setDoc(
        leaderDocRef,
        {
          playerName: profile.displayName.slice(0, 32),
          avatar: profile.avatar.slice(0, 16),
          isAnonymous: false,
          verifiedAccount: true,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Fetches user career statistics from Firestore
 */
export async function getUserStatsFromFirestore(uid: string): Promise<PlayerStats> {
  const path = `${USERS_COLLECTION}/${uid}`;
  try {
    const userDocRef = doc(db, USERS_COLLECTION, uid);
    const snap = await getDoc(userDocRef);

    if (snap.exists()) {
      const data = snap.data();
      return {
        bestHeight: data.bestHeight || 0,
        bestScore: data.bestScore || 0,
        totalGames: data.totalGames || 0,
        totalBlocksStacked: data.totalBlocksStacked || 0,
        totalPerfectDrops: data.totalPerfectDrops || 0,
        highestCombo: data.highestCombo || 0,
      };
    }

    return loadStats();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Records a game run: saves to local storage and syncs to Firestore if signed in
 */
export async function saveRunToFirestore(
  profile: PlayerProfile,
  run: RunRecord
): Promise<PlayerStats> {
  // Always record locally so all games are available offline/guest
  const localStats = recordRun(run);

  if (!auth.currentUser) {
    return localStats;
  }

  const runPath = `${RUNS_COLLECTION}/${run.id}`;

  try {
    const runDocRef = doc(db, RUNS_COLLECTION, run.id);
    await setDoc(runDocRef, {
      userId: auth.currentUser.uid,
      playerName: profile.displayName.slice(0, 32),
      avatar: profile.avatar.slice(0, 16),
      height: run.height,
      score: run.score,
      perfectDrops: run.perfectDrops,
      totalDrops: run.totalDrops,
      maxCombo: run.maxCombo,
      accuracy: run.accuracy,
      isAnonymous: false,
      theme: run.theme || 'magma',
      replaySteps: run.replaySteps || [],
      timestamp: new Date().toISOString(),
    });

    const userDocRef = doc(db, USERS_COLLECTION, auth.currentUser.uid);
    const userSnap = await getDoc(userDocRef);
    const uData = userSnap.exists() ? userSnap.data() : {};

    const prevBestScore = uData.bestScore || 0;
    const prevBestHeight = uData.bestHeight || 0;
    const prevTotalGames = uData.totalGames || 0;
    const prevBlocks = uData.totalBlocksStacked || 0;
    const prevPerfects = uData.totalPerfectDrops || 0;
    const prevHighestCombo = uData.highestCombo || 0;

    const newBestScore = Math.max(prevBestScore, run.score);
    const newBestHeight = Math.max(prevBestHeight, run.height);
    const newHighestCombo = Math.max(prevHighestCombo, run.maxCombo);

    const updatedStats: PlayerStats = {
      bestScore: newBestScore,
      bestHeight: newBestHeight,
      totalGames: prevTotalGames + 1,
      totalBlocksStacked: prevBlocks + run.totalDrops,
      totalPerfectDrops: prevPerfects + run.perfectDrops,
      highestCombo: newHighestCombo,
      lastRun: run,
    };

    await setDoc(
      userDocRef,
      {
        userId: auth.currentUser.uid,
        displayName: profile.displayName.slice(0, 32),
        avatar: profile.avatar.slice(0, 16),
        isAnonymous: false,
        email: profile.email || auth.currentUser.email || null,
        bestScore: newBestScore,
        bestHeight: newBestHeight,
        totalGames: updatedStats.totalGames,
        totalBlocksStacked: updatedStats.totalBlocksStacked,
        totalPerfectDrops: updatedStats.totalPerfectDrops,
        highestCombo: newHighestCombo,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    if (run.score > prevBestScore || !userSnap.exists() || run.score > 0) {
      const leaderDocRef = doc(db, LEADERBOARD_COLLECTION, auth.currentUser.uid);
      await setDoc(leaderDocRef, {
        userId: auth.currentUser.uid,
        playerName: profile.displayName.slice(0, 32),
        avatar: profile.avatar.slice(0, 16),
        score: newBestScore,
        height: newBestHeight,
        perfectDrops: run.perfectDrops,
        maxCombo: run.maxCombo,
        accuracy: run.accuracy,
        isAnonymous: false,
        verifiedAccount: true,
        theme: run.theme || 'magma',
        replaySteps: run.replaySteps || [],
        updatedAt: new Date().toISOString(),
      });
    }

    return updatedStats;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, runPath);
  }
}

/**
 * Subscribes to Real-Time Live Firestore Leaderboard
 */
export function subscribeToLiveLeaderboard(
  currentUserId: string,
  onUpdate: (entries: LeaderboardEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = LEADERBOARD_COLLECTION;
  const q = query(collection(db, LEADERBOARD_COLLECTION), orderBy('score', 'desc'), limit(50));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const entries: LeaderboardEntry[] = [];
      let rank = 1;

      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        entries.push({
          id: docSnap.id,
          rank: rank++,
          playerName: d.playerName || 'Anonymous Architect',
          avatar: d.avatar || '🔥',
          score: d.score || 0,
          height: d.height || 0,
          perfectDrops: d.perfectDrops || 0,
          date: d.updatedAt ? new Date(d.updatedAt).toLocaleDateString() : 'Live',
          period: 'daily',
          isCurrentPlayer: auth.currentUser ? d.userId === auth.currentUser.uid : d.userId === currentUserId,
          isGuest: !!d.isAnonymous,
          verifiedAccount: !!d.verifiedAccount,
          theme: d.theme || 'magma',
          replaySteps: Array.isArray(d.replaySteps) ? d.replaySteps : undefined,
        });
      });

      onUpdate(entries);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
      onError?.(err);
    }
  );

  return unsubscribe;
}

/**
 * Subscribes to Recent Runs for Current Player
 */
export function subscribeToPlayerRuns(
  userId: string,
  onUpdate: (runs: RunRecord[]) => void
): () => void {
  if (!auth.currentUser) {
    onUpdate(loadRecentRuns());
    return () => {};
  }

  const path = RUNS_COLLECTION;
  const q = query(
    collection(db, RUNS_COLLECTION),
    where('userId', '==', auth.currentUser.uid),
    limit(20)
  );

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const runs: RunRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        runs.push({
          id: docSnap.id,
          userId: d.userId,
          playerName: d.playerName,
          timestamp: d.timestamp ? new Date(d.timestamp).getTime() : Date.now(),
          height: d.height || 0,
          score: d.score || 0,
          perfectDrops: d.perfectDrops || 0,
          totalDrops: d.totalDrops || 0,
          maxCombo: d.maxCombo || 0,
          accuracy: d.accuracy || 0,
          isGuest: !!d.isAnonymous,
          theme: d.theme || 'magma',
          replaySteps: Array.isArray(d.replaySteps) ? d.replaySteps : undefined,
        });
      });

      runs.sort((a, b) => b.timestamp - a.timestamp);
      onUpdate(runs);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  return unsubscribe;
}
