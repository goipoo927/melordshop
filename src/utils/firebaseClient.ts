import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SavedCreation } from './creationsStore';
import type { VariantId } from './toolsCatalog';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
  };
}

export interface UserProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  bio?: string;
  preferredVariant: VariantId;
  favoriteToolIds: string[];
  recentToolIds: string[];
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface ImageHistoryDoc {
  id: string;
  ownerId: string;
  prompt: string;
  stylePreset: string;
  aspectRatio: string;
  mode: string;
  title: string;
  svgMarkup?: string;
  createdAt: string;
}

export interface WatchlistVideoDoc {
  ownerId: string;
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  watchUrl: string;
  durationLabel?: string;
  viewCountLabel?: string;
  savedAt: string;
}

export interface GameProgressDoc {
  ownerId: string;
  gameId: string;
  bestScore: number;
  lowerIsBetter: boolean;
  gamesPlayed: number;
  lastDifficulty?: string;
  achievements: string[];
  updatedAt: string;
}

export interface ActivityEntryDoc {
  id: string;
  ownerId: string;
  kind: 'tool_open' | 'creation' | 'game' | 'image' | 'video' | 'search' | 'ai_ask';
  targetId: string;
  label: string;
  detail?: string;
  createdAt: string;
}

export interface CloudUserSnapshot {
  profile: UserProfileDoc | null;
  creations: SavedCreation[];
  imageHistory: ImageHistoryDoc[];
  watchlist: WatchlistVideoDoc[];
  gameStats: Record<string, GameProgressDoc>;
  activity: ActivityEntryDoc[];
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'nuriddinlegend0101@gmail.com';

let firebaseApp: FirebaseApp | null = null;
let firestoreDb: Firestore | null = null;
let firebaseAuth: Auth | null = null;

function ensureFirebaseInit() {
  if (!firebaseApp) {
    firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!firestoreDb) {
    firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
  }
  if (!firebaseAuth) {
    firebaseAuth = getAuth(firebaseApp);
  }
  return { app: firebaseApp, db: firestoreDb, auth: firebaseAuth };
}

export function getFirebaseAuth(): Auth {
  return ensureFirebaseInit().auth;
}

export function getFirebaseDb(): Firestore {
  return ensureFirebaseInit().db;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  const info: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
    },
  };
  console.error('Firestore Operation Error:', JSON.stringify(info));
  return info;
}

export async function testFirebaseConnection(): Promise<boolean> {
  try {
    const db = getFirebaseDb();
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('client is offline') || msg.includes('Failed to get document because the client is offline')) {
      console.error('Firebase offline or misconfigured connection:', msg);
      return false;
    }
    // permission-denied on /test/connection when signed out simply confirms server reachability
    return true;
  }
}

export function subscribeToAuth(cb: (user: User | null) => void): () => void {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGooglePopup(): Promise<User> {
  const auth = getFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signUpWithEmailPassword(opts: {
  email: string;
  password: string;
  displayName: string;
}): Promise<{ user: User; verificationSent: boolean }> {
  const auth = getFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(auth, opts.email.trim(), opts.password);
  const cleanName = opts.displayName.trim().slice(0, 80) || 'Explorer';
  await updateProfile(cred.user, { displayName: cleanName });
  let verificationSent = false;
  try {
    await sendEmailVerification(cred.user);
    verificationSent = true;
  } catch {
    verificationSent = false;
  }
  return { user: cred.user, verificationSent };
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function sendAccountPasswordReset(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutAccount(): Promise<void> {
  const auth = getFirebaseAuth();
  await signOut(auth);
}

export function formatFirebaseAuthError(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: unknown }).code) : '';
  const msg = err instanceof Error ? err.message : String(err);
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled in Firebase Console (Authentication -> Sign-in method). Use Google Sign-In or enable Email/Password in Firebase Console.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Browser blocked the sign-in popup. Allow popups for this preview and try again.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Choose a stronger password (at least 6 characters).';
  }
  if (code === 'auth/requires-recent-login') {
    return 'For security, please sign out and sign back in right before deleting your account.';
  }
  return msg || 'Authentication failed.';
}

function clampString(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.length > max ? s.slice(0, max) : s;
}

function sanitizeDocId(raw: string, max = 120): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, max);
  return cleaned || `id_${Date.now()}`;
}

function timestampToIso(ts: unknown): string {
  if (typeof ts === 'string') return ts;
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function ensureCloudUserProfile(
  user: User,
  defaults: {
    preferredVariant: VariantId;
    favoriteToolIds: string[];
    recentToolIds: string[];
  }
): Promise<UserProfileDoc | null> {
  if (!user.emailVerified) return null;
  const db = getFirebaseDb();
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfileDoc;
    }
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: clampString(user.displayName || user.email?.split('@')[0], 80, 'Explorer'),
      email: clampString(user.email ?? '', 200, 'user@example.com'),
      preferredVariant: defaults.preferredVariant === 'editorial' ? 'editorial' : 'midnight',
      favoriteToolIds: defaults.favoriteToolIds.filter((x) => typeof x === 'string').slice(0, 200),
      recentToolIds: defaults.recentToolIds.filter((x) => typeof x === 'string').slice(0, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL) {
      payload.photoUrl = clampString(user.photoURL, 500);
    }
    await setDoc(ref, payload);
    const created = await getDoc(ref);
    return created.exists() ? (created.data() as UserProfileDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return null;
  }
}

export async function updateCloudUserProfile(
  user: User,
  patch: Partial<{
    displayName: string;
    bio: string;
    photoUrl: string;
    preferredVariant: VariantId;
    favoriteToolIds: string[];
    recentToolIds: string[];
  }>
): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const updateData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
      updateData.displayName = clampString(patch.displayName, 80);
    }
    if (typeof patch.bio === 'string') {
      updateData.bio = clampString(patch.bio, 300);
    }
    if (typeof patch.photoUrl === 'string') {
      updateData.photoUrl = clampString(patch.photoUrl, 500);
    }
    if (patch.preferredVariant) {
      updateData.preferredVariant = patch.preferredVariant;
    }
    if (Array.isArray(patch.favoriteToolIds)) {
      updateData.favoriteToolIds = patch.favoriteToolIds.slice(0, 200);
    }
    if (Array.isArray(patch.recentToolIds)) {
      updateData.recentToolIds = patch.recentToolIds.slice(0, 20);
    }
    await updateDoc(ref, updateData);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
    return false;
  }
}

export async function fetchCloudUserSnapshot(user: User): Promise<CloudUserSnapshot> {
  const db = getFirebaseDb();
  const empty: CloudUserSnapshot = {
    profile: null,
    creations: [],
    imageHistory: [],
    watchlist: [],
    gameStats: {},
    activity: [],
  };
  try {
    const profileSnap = await getDoc(doc(db, 'users', user.uid));
    if (profileSnap.exists()) {
      empty.profile = profileSnap.data() as UserProfileDoc;
    }

    const [creationsSnap, imagesSnap, watchlistSnap, gamesSnap, activitySnap] = await Promise.all([
      getDocs(query(collection(db, 'users', user.uid, 'creations'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'users', user.uid, 'imageHistory'), orderBy('createdAt', 'desc'), limit(40))),
      getDocs(query(collection(db, 'users', user.uid, 'watchlist'), orderBy('savedAt', 'desc'), limit(40))),
      getDocs(query(collection(db, 'users', user.uid, 'gameStats'), limit(30))),
      getDocs(query(collection(db, 'users', user.uid, 'activity'), orderBy('createdAt', 'desc'), limit(40))),
    ]);

    empty.creations = creationsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        toolId: String(data.toolId ?? ''),
        toolTitle: String(data.toolTitle ?? ''),
        title: String(data.title ?? ''),
        summary: String(data.summary ?? ''),
        createdAt: timestampToIso(data.createdAt),
      };
    });

    empty.imageHistory = imagesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? user.uid),
        prompt: String(data.prompt ?? ''),
        stylePreset: String(data.stylePreset ?? ''),
        aspectRatio: String(data.aspectRatio ?? '1:1'),
        mode: String(data.mode ?? 'ai-vector'),
        title: String(data.title ?? 'Generated Artwork'),
        svgMarkup: typeof data.svgMarkup === 'string' ? data.svgMarkup : undefined,
        createdAt: timestampToIso(data.createdAt),
      };
    });

    empty.watchlist = watchlistSnap.docs.map((d) => {
      const data = d.data();
      return {
        ownerId: String(data.ownerId ?? user.uid),
        videoId: String(data.videoId ?? d.id),
        title: String(data.title ?? ''),
        channelTitle: String(data.channelTitle ?? ''),
        thumbnailUrl: String(data.thumbnailUrl ?? ''),
        watchUrl: String(data.watchUrl ?? ''),
        durationLabel: typeof data.durationLabel === 'string' ? data.durationLabel : undefined,
        viewCountLabel: typeof data.viewCountLabel === 'string' ? data.viewCountLabel : undefined,
        savedAt: timestampToIso(data.savedAt),
      };
    });

    for (const d of gamesSnap.docs) {
      const data = d.data();
      empty.gameStats[d.id] = {
        ownerId: String(data.ownerId ?? user.uid),
        gameId: String(data.gameId ?? d.id),
        bestScore: Number(data.bestScore ?? 0),
        lowerIsBetter: Boolean(data.lowerIsBetter),
        gamesPlayed: Number(data.gamesPlayed ?? 0),
        lastDifficulty: typeof data.lastDifficulty === 'string' ? data.lastDifficulty : undefined,
        achievements: Array.isArray(data.achievements) ? data.achievements.map(String) : [],
        updatedAt: timestampToIso(data.updatedAt),
      };
    }

    empty.activity = activitySnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? user.uid),
        kind: (data.kind as ActivityEntryDoc['kind']) ?? 'tool_open',
        targetId: String(data.targetId ?? ''),
        label: String(data.label ?? ''),
        detail: typeof data.detail === 'string' ? data.detail : undefined,
        createdAt: timestampToIso(data.createdAt),
      };
    });

    return empty;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${user.uid}`);
    return empty;
  }
}

export async function saveCloudCreation(
  user: User,
  creation: SavedCreation
): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const id = sanitizeDocId(creation.id, 120);
  const path = `users/${user.uid}/creations/${id}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'creations', id), {
      ownerId: user.uid,
      toolId: sanitizeDocId(creation.toolId, 80),
      toolTitle: clampString(creation.toolTitle, 120, 'Studio Tool'),
      title: clampString(creation.title, 160, 'Saved Creation'),
      summary: clampString(creation.summary, 2000, 'Created in Melord'),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    return false;
  }
}

export async function deleteCloudCreation(user: User, creationId: string): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const id = sanitizeDocId(creationId, 120);
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'creations', id));
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/creations/${id}`);
    return false;
  }
}

export async function saveCloudImageHistory(
  user: User,
  item: Omit<ImageHistoryDoc, 'ownerId' | 'createdAt'>
): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const id = sanitizeDocId(item.id, 120);
  const path = `users/${user.uid}/imageHistory/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      prompt: clampString(item.prompt, 500, 'AI Artwork'),
      stylePreset: clampString(item.stylePreset, 60, 'Editorial Poster'),
      aspectRatio: clampString(item.aspectRatio, 16, '1:1'),
      mode: clampString(item.mode, 30, 'ai-vector'),
      title: clampString(item.title, 140, 'Untitled Artwork'),
      createdAt: serverTimestamp(),
    };
    if (item.svgMarkup && item.svgMarkup.length <= 32000) {
      payload.svgMarkup = item.svgMarkup;
    }
    await setDoc(doc(db, 'users', user.uid, 'imageHistory', id), payload);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    return false;
  }
}

export async function deleteCloudImageHistory(user: User, itemId: string): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const id = sanitizeDocId(itemId, 120);
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'imageHistory', id));
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/imageHistory/${id}`);
    return false;
  }
}

export async function saveCloudWatchlistVideo(
  user: User,
  video: Omit<WatchlistVideoDoc, 'ownerId' | 'savedAt'>
): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const id = sanitizeDocId(video.videoId, 40);
  const path = `users/${user.uid}/watchlist/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      videoId: id,
      title: clampString(video.title, 200, 'YouTube Video'),
      channelTitle: clampString(video.channelTitle, 120, 'Channel'),
      thumbnailUrl: clampString(video.thumbnailUrl, 400, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`),
      watchUrl: clampString(video.watchUrl, 400, `https://www.youtube.com/watch?v=${id}`),
      savedAt: serverTimestamp(),
    };
    if (video.durationLabel) payload.durationLabel = clampString(video.durationLabel, 24);
    if (video.viewCountLabel) payload.viewCountLabel = clampString(video.viewCountLabel, 40);
    await setDoc(doc(db, 'users', user.uid, 'watchlist', id), payload);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    return false;
  }
}

export async function deleteCloudWatchlistVideo(user: User, videoId: string): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const id = sanitizeDocId(videoId, 40);
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'watchlist', id));
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/watchlist/${id}`);
    return false;
  }
}

export async function saveCloudGameProgress(
  user: User,
  progress: Omit<GameProgressDoc, 'ownerId' | 'updatedAt'>
): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const gameId = sanitizeDocId(progress.gameId, 60);
  const path = `users/${user.uid}/gameStats/${gameId}`;
  try {
    const ref = doc(db, 'users', user.uid, 'gameStats', gameId);
    const existingSnap = await getDoc(ref);
    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      gameId,
      bestScore: Math.max(-1000000, Math.min(100000000, Number(progress.bestScore) || 0)),
      lowerIsBetter: Boolean(progress.lowerIsBetter),
      gamesPlayed: Math.max(0, Math.min(1000000, Math.floor(Number(progress.gamesPlayed) || 0))),
      achievements: progress.achievements.map((a) => clampString(a, 60)).filter(Boolean).slice(0, 24),
      updatedAt: serverTimestamp(),
    };
    if (progress.lastDifficulty) {
      payload.lastDifficulty = clampString(progress.lastDifficulty, 30);
    }
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        bestScore: payload.bestScore,
        lowerIsBetter: payload.lowerIsBetter,
        gamesPlayed: payload.gamesPlayed,
        achievements: payload.achievements,
        ...(payload.lastDifficulty ? { lastDifficulty: payload.lastDifficulty } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

export async function logCloudActivity(
  user: User,
  entry: Omit<ActivityEntryDoc, 'id' | 'ownerId' | 'createdAt'>
): Promise<boolean> {
  if (!user.emailVerified) return false;
  const db = getFirebaseDb();
  const id = `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${user.uid}/activity/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: user.uid,
      kind: entry.kind,
      targetId: clampString(entry.targetId, 120, 'platform'),
      label: clampString(entry.label, 180, 'Activity'),
      createdAt: serverTimestamp(),
    };
    if (entry.detail) {
      payload.detail = clampString(entry.detail, 400);
    }
    await setDoc(doc(db, 'users', user.uid, 'activity', id), payload);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
    return false;
  }
}

export async function deleteCurrentAccountAndCloudData(user: User): Promise<void> {
  const db = getFirebaseDb();
  const subcollections = ['creations', 'imageHistory', 'watchlist', 'gameStats', 'activity'];

  if (user.emailVerified) {
    for (const sub of subcollections) {
      const snap = await getDocs(collection(db, 'users', user.uid, sub));
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', user.uid));
  }

  await deleteUser(user);
}

export interface AccountTierStatus {
  authenticated: boolean;
  email: string | null;
  emailVerified: boolean;
  tier: 'free' | 'premium' | 'admin';
  badge: 'standard' | 'rainbow' | 'crown';
  isAdmin: boolean;
  isUnlimited: boolean;
  dailyLimit: number | null;
  usedToday: number;
  remaining: number | null;
  resetDate: string;
}

export async function getFirebaseAuthHeaders(): Promise<Record<string, string>> {
  const user = getFirebaseAuth().currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return token ? { 'X-Firebase-Id-Token': token } : {};
  } catch {
    return {};
  }
}

export async function fetchAccountTierStatus(): Promise<AccountTierStatus> {
  const headers = await getFirebaseAuthHeaders();
  const res = await fetch('/api/account/status', { headers });
  if (!res.ok) {
    return {
      authenticated: false,
      email: null,
      emailVerified: false,
      tier: 'free',
      badge: 'standard',
      isAdmin: false,
      isUnlimited: false,
      dailyLimit: 8,
      usedToday: 0,
      remaining: 8,
      resetDate: new Date().toISOString().slice(0, 10),
    };
  }
  return (await res.json()) as AccountTierStatus;
}

export async function redeemTelegramStarsCode(code: string): Promise<{
  ok: boolean;
  error?: string;
  status?: AccountTierStatus;
}> {
  const authHeaders = await getFirebaseAuthHeaders();
  const res = await fetch('/api/account/redeem-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({ code }),
  });
  const data = (await res.json()) as AccountTierStatus & { ok?: boolean; error?: string };
  if (!res.ok) {
    return { ok: false, error: data.error || 'Could not redeem code.' };
  }
  return { ok: true, status: data };
}

let aiFetchInterceptorInstalled = false;
export function installAiAuthFetchInterceptor(): void {
  if (aiFetchInterceptorInstalled || typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  aiFetchInterceptorInstalled = true;

  try {
    const origFetch = window.fetch.bind(window);
    const wrappedFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr.startsWith('/api/ai/') || urlStr.startsWith('/api/account/') || urlStr.startsWith('/api/geo/guide')) {
        const user = getFirebaseAuth().currentUser;
        if (user) {
          try {
            const token = await user.getIdToken();
            if (token) {
              const nextHeaders = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
              if (!nextHeaders.has('X-Firebase-Id-Token')) {
                nextHeaders.set('X-Firebase-Id-Token', token);
              }
              const res = await origFetch(input, { ...init, headers: nextHeaders });
              if (urlStr.startsWith('/api/ai/') || urlStr.startsWith('/api/geo/guide')) {
                window.dispatchEvent(new CustomEvent('melord-quota-refresh'));
              }
              return res;
            }
          } catch {
            // fall through to normal fetch
          }
        }
        const res = await origFetch(input, init);
        if (urlStr.startsWith('/api/ai/') || urlStr.startsWith('/api/geo/guide')) {
          window.dispatchEvent(new CustomEvent('melord-quota-refresh'));
        }
        return res;
      }
      return origFetch(input, init);
    };

    const ownDesc = Object.getOwnPropertyDescriptor(window, 'fetch');
    const protoDesc = !ownDesc ? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window) || {}, 'fetch') : undefined;
    const desc = ownDesc || protoDesc;

    if (desc && desc.writable && !desc.get) {
      window.fetch = wrappedFetch;
    } else if (!ownDesc || ownDesc.configurable) {
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        writable: true,
        configurable: true,
        enumerable: ownDesc ? ownDesc.enumerable : true,
      });
    }
  } catch {
    // Environment exposes a non-configurable/read-only window.fetch getter; skip monkey-patching safely.
  }
}
