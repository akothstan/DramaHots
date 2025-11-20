import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  setDoc,
  Timestamp,
  updateDoc
} from 'firebase/firestore';
import { db } from './firebase';
import { Movie, Series, Story } from '@/types';

const CONTENT_SYNC_DOC_REF = doc(db, 'adminState', 'contentSync');
export const AUTO_CONTENT_SYNC_INTERVAL_MS = 1000 * 60 * 60 * 2; // 2 hours

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'from', 'this', 'have', 'has', 'are', 'was', 'were', 'will', 'shall', 'into',
  'over', 'under', 'about', 'after', 'before', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'by', 'is', 'be', 'or', 'as',
  'na', 'ya', 'kwa', 'hii', 'sana', 'bila', 'katika', 'kwenye'
]);

const MAX_KEYWORDS = 80;

export type ContentSyncSource = 'auto' | 'manual';

export interface ContentSyncSummary {
  moviesChecked: number;
  moviesUpdated: number;
  seriesChecked: number;
  seriesUpdated: number;
  storiesChecked: number;
  storiesUpdated: number;
  totalChecked: number;
  totalUpdated: number;
  durationMs: number;
}

export interface ContentSyncStatus {
  status: 'idle' | 'running';
  runningSince: Date | null;
  lastRunAt: Date | null;
  lastRunSource: ContentSyncSource | null;
  lastRunBy: string | null;
  lastRunSummary: ContentSyncSummary | null;
  lastError: string | null;
}

export const DEFAULT_CONTENT_SYNC_STATUS: ContentSyncStatus = {
  status: 'idle',
  runningSince: null,
  lastRunAt: null,
  lastRunSource: null,
  lastRunBy: null,
  lastRunSummary: null,
  lastError: null
};

const tokenize = (value: string): string[] => {
  if (!value) return [];
  const normalized = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');

  return normalized
    .split(/[^a-z0-9]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
};

const keywordSetFromParts = (parts: Array<string | string[] | null | undefined>): string[] => {
  const keywords = new Set<string>();

  parts.forEach((part) => {
    if (!part) return;

    if (Array.isArray(part)) {
      part.forEach((entry) => {
        if (!entry) return;
        const compact = entry
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (compact && compact.length <= 48) {
          keywords.add(compact);
        }
        tokenize(entry).forEach((token) => keywords.add(token));
      });
    } else {
      const compact = part
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (compact && compact.length <= 64) {
        keywords.add(compact);
      }
      tokenize(part).forEach((token) => keywords.add(token));
    }
  });

  const results = Array.from(keywords).filter(Boolean);
  results.sort();

  if (results.length > MAX_KEYWORDS) {
    return results.slice(0, MAX_KEYWORDS);
  }

  return results;
};

const arraysEqual = (a: string[], b: string[]) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
};

const ensureContentSyncDoc = async () => {
  const snapshot = await getDoc(CONTENT_SYNC_DOC_REF);
  if (!snapshot.exists()) {
    await setDoc(CONTENT_SYNC_DOC_REF, {
      status: 'idle',
      runningSince: null,
      lastRunAt: null,
      lastRunSource: null,
      lastRunBy: null,
      lastRunSummary: null,
      lastError: null
    });
  }
};

const normalizeTimestamp = (value: any): Date | null => {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed);
  }
  return null;
};

export const getContentSyncStatus = async (): Promise<ContentSyncStatus> => {
  await ensureContentSyncDoc();
  const snapshot = await getDoc(CONTENT_SYNC_DOC_REF);
  if (!snapshot.exists()) {
    return DEFAULT_CONTENT_SYNC_STATUS;
  }
  const data = snapshot.data() ?? {};

  return {
    status: data.status === 'running' ? 'running' : 'idle',
    runningSince: normalizeTimestamp(data.runningSince),
    lastRunAt: normalizeTimestamp(data.lastRunAt),
    lastRunSource: data.lastRunSource ?? null,
    lastRunBy: data.lastRunBy ?? null,
    lastRunSummary: data.lastRunSummary ?? null,
    lastError: data.lastError ?? null
  };
};

interface SyncCollectionResult {
  checked: number;
  updated: number;
}

const syncMovies = async (): Promise<SyncCollectionResult> => {
  const snapshot = await getDocs(collection(db, 'movies'));
  let updated = 0;

  for (const docSnapshot of snapshot.docs) {
    const data = docSnapshot.data() as Movie & { searchKeywords?: string[]; syncedAt?: Timestamp };
    const keywords = keywordSetFromParts([
      data.title,
      data.description,
      data.director,
      data.language,
      data.genre,
      data.cast,
      data.requiredPackages?.map((pkg) => pkg.toLowerCase())
    ]);

    const existingKeywords = Array.isArray(data.searchKeywords)
      ? [...data.searchKeywords].map((keyword) => keyword.toLowerCase()).sort()
      : [];

    const needsUpdate = !arraysEqual(keywords, existingKeywords);
    const syncedAt = data.syncedAt instanceof Timestamp ? data.syncedAt.toDate() : null;

    if (needsUpdate || !syncedAt) {
      await updateDoc(docSnapshot.ref, {
        searchKeywords: keywords,
        syncedAt: Timestamp.now()
      });
      updated += 1;
    }
  }

  return {
    checked: snapshot.size,
    updated
  };
};

const syncSeries = async (): Promise<SyncCollectionResult> => {
  const snapshot = await getDocs(collection(db, 'series'));
  let updated = 0;

  for (const docSnapshot of snapshot.docs) {
    const data = docSnapshot.data() as Series & { searchKeywords?: string[]; syncedAt?: Timestamp };
    const keywords = keywordSetFromParts([
      data.title,
      data.description,
      data.language,
      data.genre,
      data.cast,
      data.requiredPackages?.map((pkg) => pkg.toLowerCase())
    ]);

    const existingKeywords = Array.isArray(data.searchKeywords)
      ? [...data.searchKeywords].map((keyword) => keyword.toLowerCase()).sort()
      : [];

    const needsUpdate = !arraysEqual(keywords, existingKeywords);
    const syncedAt = data.syncedAt instanceof Timestamp ? data.syncedAt.toDate() : null;

    if (needsUpdate || !syncedAt) {
      await updateDoc(docSnapshot.ref, {
        searchKeywords: keywords,
        syncedAt: Timestamp.now()
      });
      updated += 1;
    }
  }

  return {
    checked: snapshot.size,
    updated
  };
};

const syncStories = async (): Promise<SyncCollectionResult> => {
  const snapshot = await getDocs(collection(db, 'stories'));
  let updated = 0;

  for (const docSnapshot of snapshot.docs) {
    const data = docSnapshot.data() as Story & { searchKeywords?: string[]; syncedAt?: Timestamp };
    const keywords = keywordSetFromParts([
      data.title,
      data.content,
      data.author,
      data.language,
      data.genre,
      data.requiredPackages?.map((pkg) => pkg.toLowerCase())
    ]);

    const existingKeywords = Array.isArray(data.searchKeywords)
      ? [...data.searchKeywords].map((keyword) => keyword.toLowerCase()).sort()
      : [];

    const needsUpdate = !arraysEqual(keywords, existingKeywords);
    const syncedAt = data.syncedAt instanceof Timestamp ? data.syncedAt.toDate() : null;

    if (needsUpdate || !syncedAt) {
      await updateDoc(docSnapshot.ref, {
        searchKeywords: keywords,
        syncedAt: Timestamp.now()
      });
      updated += 1;
    }
  }

  return {
    checked: snapshot.size,
    updated
  };
};

export const synchronizeContentLibrary = async ({
  source,
  requestedBy
}: {
  source: ContentSyncSource;
  requestedBy?: string | null;
}): Promise<{ summary: ContentSyncSummary; status: ContentSyncStatus }> => {
  await ensureContentSyncDoc();

  try {
    await runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(CONTENT_SYNC_DOC_REF);
      const data = snapshot.data() ?? {};

      if (data.status === 'running') {
        throw new Error('SYNC_ALREADY_RUNNING');
      }

      transaction.set(
        CONTENT_SYNC_DOC_REF,
        {
          status: 'running',
          runningSince: Timestamp.now(),
          lastRunSource: source,
          lastRunBy: requestedBy ?? null,
          lastError: null
        },
        { merge: true }
      );
    });
  } catch (error: any) {
    if (error instanceof Error && error.message === 'SYNC_ALREADY_RUNNING') {
      throw error;
    }
    console.error('Failed to mark content sync as running:', error);
    throw new Error('FAILED_TO_START_SYNC');
  }

  const startedAt = Date.now();
  const summary: ContentSyncSummary = {
    moviesChecked: 0,
    moviesUpdated: 0,
    seriesChecked: 0,
    seriesUpdated: 0,
    storiesChecked: 0,
    storiesUpdated: 0,
    totalChecked: 0,
    totalUpdated: 0,
    durationMs: 0
  };

  try {
    const [movies, series, stories] = await Promise.all([syncMovies(), syncSeries(), syncStories()]);

    summary.moviesChecked = movies.checked;
    summary.moviesUpdated = movies.updated;
    summary.seriesChecked = series.checked;
    summary.seriesUpdated = series.updated;
    summary.storiesChecked = stories.checked;
    summary.storiesUpdated = stories.updated;
    summary.totalChecked = movies.checked + series.checked + stories.checked;
    summary.totalUpdated = movies.updated + series.updated + stories.updated;
    summary.durationMs = Date.now() - startedAt;

    await setDoc(
      CONTENT_SYNC_DOC_REF,
      {
        status: 'idle',
        runningSince: null,
        lastRunAt: Timestamp.now(),
        lastRunSource: source,
        lastRunBy: requestedBy ?? null,
        lastRunSummary: summary,
        lastError: null
      },
      { merge: true }
    );
  } catch (error: any) {
    console.error('Content sync failed:', error);
    await setDoc(
      CONTENT_SYNC_DOC_REF,
      {
        status: 'idle',
        runningSince: null,
        lastRunAt: Timestamp.now(),
        lastRunSource: source,
        lastRunBy: requestedBy ?? null,
        lastRunSummary: summary,
        lastError: error instanceof Error ? error.message : 'Content sync failed'
      },
      { merge: true }
    );
    throw error;
  }

  const status = await getContentSyncStatus();
  return { summary, status };
};

export const subscribeToContentSyncStatus = (
  callback: (status: ContentSyncStatus) => void,
  onError?: (error: Error) => void
) =>
  onSnapshot(
    CONTENT_SYNC_DOC_REF,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(DEFAULT_CONTENT_SYNC_STATUS);
        return;
      }
      const data = snapshot.data() ?? {};
      callback({
        status: data.status === 'running' ? 'running' : 'idle',
        runningSince: normalizeTimestamp(data.runningSince),
        lastRunAt: normalizeTimestamp(data.lastRunAt),
        lastRunSource: data.lastRunSource ?? null,
        lastRunBy: data.lastRunBy ?? null,
        lastRunSummary: data.lastRunSummary ?? null,
        lastError: data.lastError ?? null
      });
    },
    (error) => {
      console.error('Content sync subscription error:', error);
      if (onError) {
        onError(error);
      }
    }
  );

