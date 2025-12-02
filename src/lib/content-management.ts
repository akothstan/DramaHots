import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  getDoc,
  query, 
  orderBy, 
  where,
  onSnapshot,
  Timestamp,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { Movie, Series, Story, Season, Episode, SubscriptionPackage } from '@/types';

// Content Management Functions

// Movies Management
export const addMovie = async (movieData: Omit<Movie, 'id' | 'createdAt' | 'updatedAt' | 'views'>) => {
  try {
    // Normalize requiredPackages to uppercase to match Firestore package IDs
    const normalizedData = {
      ...movieData,
      requiredPackages: movieData.requiredPackages?.map(pkg => (pkg || '').toUpperCase().trim()) || []
    };
    
    const docRef = await addDoc(collection(db, 'movies'), {
      ...normalizedData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      views: 0,
      isActive: true
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding movie:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const updateMovie = async (movieId: string, movieData: Partial<Movie>) => {
  try {
    // Normalize requiredPackages to uppercase if provided
    const normalizedData = movieData.requiredPackages 
      ? { ...movieData, requiredPackages: movieData.requiredPackages.map(pkg => (pkg || '').toUpperCase().trim()) }
      : movieData;
    
    const movieRef = doc(db, 'movies', movieId);
    await updateDoc(movieRef, {
      ...normalizedData,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating movie:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const deleteMovie = async (movieId: string) => {
  try {
    await deleteDoc(doc(db, 'movies', movieId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting movie:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const getMovies = async () => {
  try {
    const q = query(collection(db, 'movies'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    const movies = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        searchKeywords: Array.isArray(data.searchKeywords) ? data.searchKeywords : [],
        syncedAt: data.syncedAt?.toDate ? data.syncedAt.toDate() : data.syncedAt ?? null,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        releaseDate: data.releaseDate?.toDate ? data.releaseDate.toDate() : new Date()
      } as Movie;
    });
    return { success: true, data: movies };
  } catch (error) {
    console.error('Error getting movies:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const subscribeToMovies = (callback: (movies: Movie[]) => void) => {
  const q = query(collection(db, 'movies'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const movies = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        searchKeywords: Array.isArray(data.searchKeywords) ? data.searchKeywords : [],
        syncedAt: data.syncedAt?.toDate ? data.syncedAt.toDate() : data.syncedAt ?? null,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        releaseDate: data.releaseDate?.toDate ? data.releaseDate.toDate() : new Date()
      } as Movie;
    });
    callback(movies);
  });
};

// Series Management
export const addSeries = async (seriesData: Omit<Series, 'id' | 'createdAt' | 'updatedAt' | 'views'>) => {
  try {
    // Normalize requiredPackages to uppercase to match Firestore package IDs
    const normalizedData = {
      ...seriesData,
      requiredPackages: seriesData.requiredPackages?.map(pkg => (pkg || '').toUpperCase().trim()) || []
    };
    
    const docRef = await addDoc(collection(db, 'series'), {
      ...normalizedData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      views: 0,
      isActive: true
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding series:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const updateSeries = async (seriesId: string, seriesData: Partial<Series>) => {
  try {
    // Normalize requiredPackages to uppercase if provided
    const normalizedData = seriesData.requiredPackages 
      ? { ...seriesData, requiredPackages: seriesData.requiredPackages.map(pkg => (pkg || '').toUpperCase().trim()) }
      : seriesData;
    
    const seriesRef = doc(db, 'series', seriesId);
    await updateDoc(seriesRef, {
      ...normalizedData,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating series:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const deleteSeries = async (seriesId: string) => {
  try {
    await deleteDoc(doc(db, 'series', seriesId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting series:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const getSeries = async () => {
  try {
    const q = query(collection(db, 'series'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    
    const series = await Promise.all(
      querySnapshot.docs.map(async (doc) => {
        const seriesData = doc.data();
        
        // Get seasons count for this series
        const seasonsQuery = query(collection(db, 'seasons'), where('seriesId', '==', doc.id));
        const seasonsSnapshot = await getDocs(seasonsQuery);
        const totalSeasons = seasonsSnapshot.size;
        
        return {
          id: doc.id,
          ...seriesData,
          searchKeywords: Array.isArray(seriesData.searchKeywords) ? seriesData.searchKeywords : [],
          syncedAt: seriesData.syncedAt?.toDate ? seriesData.syncedAt.toDate() : seriesData.syncedAt ?? null,
          totalSeasons,
          createdAt: seriesData.createdAt?.toDate() || new Date(),
          updatedAt: seriesData.updatedAt?.toDate() || new Date()
        } as Series;
      })
    );
    
    return { success: true, data: series };
  } catch (error) {
    console.error('Error getting series:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const subscribeToSeries = (callback: (series: Series[]) => void) => {
  const q = query(collection(db, 'series'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, async (querySnapshot) => {
    const series = await Promise.all(
      querySnapshot.docs.map(async (doc) => {
        const seriesData = doc.data();
        
        // Get seasons count for this series
        const seasonsQuery = query(collection(db, 'seasons'), where('seriesId', '==', doc.id));
        const seasonsSnapshot = await getDocs(seasonsQuery);
        const totalSeasons = seasonsSnapshot.size;
        
        return {
          id: doc.id,
          ...seriesData,
          searchKeywords: Array.isArray(seriesData.searchKeywords) ? seriesData.searchKeywords : [],
          syncedAt: seriesData.syncedAt?.toDate ? seriesData.syncedAt.toDate() : seriesData.syncedAt ?? null,
          totalSeasons,
          createdAt: seriesData.createdAt?.toDate() || new Date(),
          updatedAt: seriesData.updatedAt?.toDate() || new Date()
        } as Series;
      })
    );
    callback(series);
  });
};

// Stories Management
export const addStory = async (storyData: Omit<Story, 'id' | 'createdAt' | 'updatedAt' | 'views'>) => {
  try {
    const docRef = await addDoc(collection(db, 'stories'), {
      ...storyData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      views: 0,
      isActive: true
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding story:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const updateStory = async (storyId: string, storyData: Partial<Story>) => {
  try {
    const storyRef = doc(db, 'stories', storyId);
    await updateDoc(storyRef, {
      ...storyData,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating story:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const deleteStory = async (storyId: string) => {
  try {
    await deleteDoc(doc(db, 'stories', storyId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting story:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const getStories = async () => {
  try {
    const q = query(collection(db, 'stories'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    const stories = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      searchKeywords: Array.isArray(doc.data().searchKeywords) ? doc.data().searchKeywords : [],
      syncedAt: doc.data().syncedAt?.toDate ? doc.data().syncedAt.toDate() : doc.data().syncedAt ?? null,
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    })) as Story[];
    return { success: true, data: stories };
  } catch (error) {
    console.error('Error getting stories:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const subscribeToStories = (callback: (stories: Story[]) => void) => {
  const q = query(collection(db, 'stories'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const stories = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      searchKeywords: Array.isArray(doc.data().searchKeywords) ? doc.data().searchKeywords : [],
      syncedAt: doc.data().syncedAt?.toDate ? doc.data().syncedAt.toDate() : doc.data().syncedAt ?? null,
      createdAt: doc.data().createdAt?.toDate() || new Date(),
      updatedAt: doc.data().updatedAt?.toDate() || new Date()
    })) as Story[];
    callback(stories);
  });
};

// Content Statistics
export const getContentStats = async () => {
  try {
    const [moviesResult, seriesResult, storiesResult] = await Promise.all([
      getMovies(),
      getSeries(),
      getStories()
    ]);

    const totalMovies = moviesResult.data?.length || 0;
    const totalSeries = seriesResult.data?.length || 0;
    const totalStories = storiesResult.data?.length || 0;
    const totalContent = totalMovies + totalSeries + totalStories;

    const activeMovies = moviesResult.data?.filter(m => m.isActive).length || 0;
    const activeSeries = seriesResult.data?.filter(s => s.isActive).length || 0;
    const activeStories = storiesResult.data?.filter(s => s.isActive).length || 0;
    const activeContent = activeMovies + activeSeries + activeStories;

    return {
      success: true,
      data: {
        totalMovies,
        totalSeries,
        totalStories,
        totalContent,
        activeMovies,
        activeSeries,
        activeStories,
        activeContent
      }
    };
  } catch (error) {
    console.error('Error getting content stats:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

// Utility Functions
export const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
};

export const formatReadTime = (minutes: number) => {
  return `${minutes} min read`;
};

export const getContentTypeIcon = (type: 'movie' | 'series' | 'story' | 'game') => {
  switch (type) {
    case 'movie': return '🎬';
    case 'series': return '📺';
    case 'story': return '📖';
    case 'game': return '🎮';
    default: return '📄';
  }
};

export const getContentTypeColor = (type: 'movie' | 'series' | 'story' | 'game') => {
  switch (type) {
    case 'movie': return 'text-red-400 bg-red-500/20';
    case 'series': return 'text-blue-400 bg-blue-500/20';
    case 'story': return 'text-green-400 bg-green-500/20';
    case 'game': return 'text-purple-400 bg-purple-500/20';
    default: return 'text-gray-400 bg-gray-500/20';
  }
};

// Seasons Management
export const addSeason = async (seasonData: Omit<Season, 'id' | 'createdAt' | 'updatedAt' | 'episodes'>) => {
  try {
    const docRef = await addDoc(collection(db, 'seasons'), {
      ...seasonData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      episodes: []
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding season:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const updateSeason = async (seasonId: string, seasonData: Partial<Season>) => {
  try {
    const seasonRef = doc(db, 'seasons', seasonId);
    await updateDoc(seasonRef, {
      ...seasonData,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating season:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const deleteSeason = async (seasonId: string) => {
  try {
    // First, delete all episodes in this season
    const episodesQuery = query(collection(db, 'episodes'), where('seasonId', '==', seasonId));
    const episodesSnapshot = await getDocs(episodesQuery);
    
    const deleteEpisodePromises = episodesSnapshot.docs.map(episodeDoc => 
      deleteDoc(doc(db, 'episodes', episodeDoc.id))
    );
    await Promise.all(deleteEpisodePromises);
    
    // Then delete the season
    await deleteDoc(doc(db, 'seasons', seasonId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting season:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const getSeasonsBySeries = async (seriesId: string) => {
  try {
    const q = query(
      collection(db, 'seasons'), 
      where('seriesId', '==', seriesId)
    );
    const querySnapshot = await getDocs(q);
    const seasons = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        episodes: data.episodes || []
      } as Season;
    });
    
    // Sort seasons by season number in memory
    seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
    
    return { success: true, data: seasons };
  } catch (error) {
    console.error('Error getting seasons:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const subscribeToSeasons = (seriesId: string, callback: (seasons: Season[]) => void) => {
  const q = query(
    collection(db, 'seasons'), 
    where('seriesId', '==', seriesId)
  );
  return onSnapshot(q, (querySnapshot) => {
    const seasons = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        episodes: data.episodes || []
      } as Season;
    });
    
    // Sort seasons by season number in memory
    seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
    
    callback(seasons);
  });
};

// Episodes Management
export const addEpisode = async (episodeData: Omit<Episode, 'id' | 'createdAt' | 'updatedAt' | 'views'>) => {
  try {
    const docRef = await addDoc(collection(db, 'episodes'), {
      ...episodeData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      views: 0
    });
    
    // Update the season's total episodes count
    const seasonRef = doc(db, 'seasons', episodeData.seasonId);
    const seasonDoc = await getDoc(seasonRef);
    if (seasonDoc.exists()) {
      const currentTotal = seasonDoc.data().totalEpisodes || 0;
      await updateDoc(seasonRef, {
        totalEpisodes: currentTotal + 1,
        updatedAt: serverTimestamp()
      });
    }
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding episode:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const updateEpisode = async (episodeId: string, episodeData: Partial<Episode>) => {
  try {
    const episodeRef = doc(db, 'episodes', episodeId);
    await updateDoc(episodeRef, {
      ...episodeData,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating episode:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const deleteEpisode = async (episodeId: string) => {
  try {
    // Get episode data to update season count
    const episodeRef = doc(db, 'episodes', episodeId);
    const episodeDoc = await getDoc(episodeRef);
    
    if (episodeDoc.exists()) {
      const episodeData = episodeDoc.data();
      const seasonId = episodeData.seasonId;
      
      // Delete the episode
      await deleteDoc(episodeRef);
      
      // Update the season's total episodes count
      const seasonRef = doc(db, 'seasons', seasonId);
      const seasonDoc = await getDoc(seasonRef);
      if (seasonDoc.exists()) {
        const currentTotal = seasonDoc.data().totalEpisodes || 0;
        await updateDoc(seasonRef, {
          totalEpisodes: Math.max(0, currentTotal - 1),
          updatedAt: serverTimestamp()
        });
      }
    } else {
      await deleteDoc(episodeRef);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting episode:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const getEpisodesBySeason = async (seasonId: string) => {
  try {
    const q = query(
      collection(db, 'episodes'), 
      where('seasonId', '==', seasonId)
    );
    const querySnapshot = await getDocs(q);
    const episodes = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
      } as Episode;
    });
    
    // Sort episodes by episode number in memory
    episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
    
    return { success: true, data: episodes };
  } catch (error) {
    console.error('Error getting episodes:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const subscribeToEpisodes = (seasonId: string, callback: (episodes: Episode[]) => void) => {
  const q = query(
    collection(db, 'episodes'), 
    where('seasonId', '==', seasonId)
  );
  return onSnapshot(q, (querySnapshot) => {
    const episodes = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
      } as Episode;
    });
    
    // Sort episodes by episode number in memory
    episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
    
    callback(episodes);
  });
};
