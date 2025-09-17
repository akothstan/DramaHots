import { db } from './firebase';
import { collection, doc, setDoc, getDoc, query, where, orderBy, getDocs, limit } from 'firebase/firestore';

export interface WatchHistoryEntry {
  id: string;
  userId: string;
  movieId?: string;
  seriesId?: string;
  episodeId?: string;
  contentType: 'movie' | 'episode';
  progress: number; // 0-100
  duration: number; // in seconds
  completed: boolean;
  lastPosition: number; // in seconds
  lastWatched: Date;
  seasonNumber?: number;
  episodeNumber?: number;
}

export const watchHistoryService = {
  async updateWatchHistory(data: Partial<WatchHistoryEntry>): Promise<void> {
    try {
      const historyId = `${data.userId}_${data.movieId || data.episodeId}_${Date.now()}`;
      const historyRef = doc(db, 'watchHistory', historyId);
      
      const historyData: WatchHistoryEntry = {
        id: historyId,
        userId: data.userId!,
        movieId: data.movieId,
        seriesId: data.seriesId,
        episodeId: data.episodeId,
        contentType: data.contentType!,
        progress: data.progress!,
        duration: data.duration!,
        completed: data.completed!,
        lastPosition: data.lastPosition!,
        lastWatched: new Date(),
        seasonNumber: data.seasonNumber,
        episodeNumber: data.episodeNumber
      };
      
      await setDoc(historyRef, historyData, { merge: true });
    } catch (error) {
      console.error('Error updating watch history:', error);
      throw error;
    }
  },

  async getWatchHistory(userId: string, limitCount: number = 50): Promise<WatchHistoryEntry[]> {
    try {
      const historyRef = collection(db, 'watchHistory');
      const q = query(
        historyRef,
        where('userId', '==', userId),
        orderBy('lastWatched', 'desc'),
        limit(limitCount)
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as WatchHistoryEntry));
    } catch (error) {
      console.error('Error getting watch history:', error);
      return [];
    }
  },

  async getWatchHistoryForContent(userId: string, contentId: string, contentType: 'movie' | 'episode'): Promise<WatchHistoryEntry | null> {
    try {
      const historyRef = collection(db, 'watchHistory');
      const q = query(
        historyRef,
        where('userId', '==', userId),
        where(contentType === 'movie' ? 'movieId' : 'episodeId', '==', contentId),
        orderBy('lastWatched', 'desc'),
        limit(1)
      );
      
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return null;
      
      const doc = querySnapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data()
      } as WatchHistoryEntry;
    } catch (error) {
      console.error('Error getting watch history for content:', error);
      return null;
    }
  }
};
