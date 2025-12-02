import { 
  collection, 
  doc, 
  getDocs, 
  getDoc,
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  Timestamp,
  increment
} from 'firebase/firestore';
import { db } from './firebase';
import { Movie, Series, Story, Episode, Season, User, SubscriptionPackage } from '@/types';
import { hasAccessToContent } from './subscriptions';

// Convert Google Drive share link to embed link
export const convertGoogleDriveUrl = (shareUrl: string): string => {
  if (!shareUrl) return '';
  
  // Extract file ID from various Google Drive URL formats
  const fileIdRegex = /\/d\/([a-zA-Z0-9-_]+)/;
  const match = shareUrl.match(fileIdRegex);
  
  if (match && match[1]) {
    const fileId = match[1];
    return `https://drive.google.com/file/d/${fileId}/preview`;
  }
  
  return shareUrl;
};

// Movies
export const getMovies = async (isAdult: boolean = false, requiredPackages?: SubscriptionPackage[]): Promise<Movie[]> => {
  try {
    // Simplified query to avoid composite index requirements
    let q = query(
      collection(db, 'movies'),
      where('isActive', '==', true),
      where('isAdult', '==', isAdult)
    );

    const querySnapshot = await getDocs(q);
    const movies = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        ...data,
        id: doc.id,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        releaseDate: data.releaseDate?.toDate ? data.releaseDate.toDate() : new Date(),
      } as Movie;
    });

    // Sort in memory to avoid index requirement
    return movies.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error fetching movies:', error);
    return [];
  }
};

export const getMovieById = async (id: string): Promise<Movie | null> => {
  try {
    const docRef = doc(db, 'movies', id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        ...data,
        id: docSnap.id,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        releaseDate: data.releaseDate?.toDate ? data.releaseDate.toDate() : new Date(),
      } as Movie;
    }
    return null;
  } catch (error) {
    console.error('Error fetching movie:', error);
    return null;
  }
};

export const incrementMovieViews = async (movieId: string): Promise<void> => {
  try {
    const movieRef = doc(db, 'movies', movieId);
    await updateDoc(movieRef, {
      views: increment(1)
    });
  } catch (error) {
    console.error('Error incrementing movie views:', error);
  }
};

// Series
export const getSeries = async (isAdult: boolean = false, requiredPackages?: SubscriptionPackage[]): Promise<Series[]> => {
  try {
    // Simplified query to avoid composite index requirements
    let q = query(
      collection(db, 'series'),
      where('isActive', '==', true),
      where('isAdult', '==', isAdult)
    );

    const querySnapshot = await getDocs(q);
    const seriesData = await Promise.all(
      querySnapshot.docs.map(async (seriesDoc) => {
        const seriesData = seriesDoc.data();
        
        // Get seasons for this series
        const seasonsQuery = query(
          collection(db, 'seasons'),
          where('seriesId', '==', seriesDoc.id)
        );
        const seasonsSnapshot = await getDocs(seasonsQuery);
        
        const seasons = await Promise.all(
          seasonsSnapshot.docs.map(async (seasonDoc) => {
            const seasonData = seasonDoc.data();
            
            // Get episodes for this season
            const episodesQuery = query(
              collection(db, 'episodes'),
              where('seasonId', '==', seasonDoc.id)
            );
            const episodesSnapshot = await getDocs(episodesQuery);
            
            const episodes = episodesSnapshot.docs.map(episodeDoc => ({
              ...episodeDoc.data(),
              id: episodeDoc.id,
              createdAt: episodeDoc.data().createdAt?.toDate ? episodeDoc.data().createdAt.toDate() : new Date(),
              updatedAt: episodeDoc.data().updatedAt?.toDate ? episodeDoc.data().updatedAt.toDate() : new Date(),
            })) as Episode[];

            // Sort episodes by episode number in memory
            episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);

            return {
              ...seasonData,
              id: seasonDoc.id,
              episodes,
              createdAt: seasonData.createdAt?.toDate ? seasonData.createdAt.toDate() : new Date(),
              updatedAt: seasonData.updatedAt?.toDate ? seasonData.updatedAt.toDate() : new Date(),
            } as Season;
          })
        );

        // Sort seasons by season number in memory
        seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);

        return {
          ...seriesData,
          id: seriesDoc.id,
          seasons,
          createdAt: seriesData.createdAt?.toDate ? seriesData.createdAt.toDate() : new Date(),
          updatedAt: seriesData.updatedAt?.toDate ? seriesData.updatedAt.toDate() : new Date(),
        } as Series;
      })
    );

    // Sort series by creation date in memory
    return seriesData.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error fetching series:', error);
    return [];
  }
};

export const getSeriesById = async (id: string): Promise<Series | null> => {
  try {
    const docRef = doc(db, 'series', id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      
      // Get seasons
      const seasonsQuery = query(
        collection(db, 'seasons'),
        where('seriesId', '==', id)
      );
      const seasonsSnapshot = await getDocs(seasonsQuery);
      
      // Get series requiredPackages once (normalize to ensure consistency)
      const seriesRequiredPackages = Array.isArray(data.requiredPackages) && data.requiredPackages.length > 0
        ? data.requiredPackages.map(pkg => (pkg || '').toUpperCase().trim())
        : [];
      
      const seasons = await Promise.all(
        seasonsSnapshot.docs.map(async (seasonDoc) => {
          const seasonData = seasonDoc.data();
          
          // Get episodes
          const episodesQuery = query(
            collection(db, 'episodes'),
            where('seasonId', '==', seasonDoc.id)
          );
          const episodesSnapshot = await getDocs(episodesQuery);
          
          const episodes = episodesSnapshot.docs.map(episodeDoc => {
            const episodeData = episodeDoc.data();
            // Check if episode has its own requiredPackages (non-empty array)
            const episodeRequiredPackages = Array.isArray(episodeData.requiredPackages) && episodeData.requiredPackages.length > 0
              ? episodeData.requiredPackages.map(pkg => (pkg || '').toUpperCase().trim())
              : seriesRequiredPackages; // Fallback to series requiredPackages
            
            return {
              ...episodeData,
              id: episodeDoc.id,
              createdAt: episodeData.createdAt.toDate(),
              updatedAt: episodeData.updatedAt.toDate(),
              // Inherit subscription requirements and adult flag from parent series
              requiredPackages: episodeRequiredPackages,
              isAdult: episodeData.isAdult !== undefined ? episodeData.isAdult : (data.isAdult || false),
            } as Episode;
          });

          // Sort episodes by episode number in ascending order (1, 2, 3...)
          episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);

          return {
            ...seasonData,
            id: seasonDoc.id,
            episodes,
            createdAt: seasonData.createdAt.toDate(),
            updatedAt: seasonData.updatedAt.toDate(),
          } as Season;
        })
      );

      // Sort seasons by season number in memory
      seasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
      
      // Normalize series requiredPackages
      const normalizedSeriesRequiredPackages = Array.isArray(data.requiredPackages) && data.requiredPackages.length > 0
        ? data.requiredPackages.map(pkg => (pkg || '').toUpperCase().trim())
        : [];
      
      const seriesData = {
        ...data,
        id: docSnap.id,
        seasons,
        requiredPackages: normalizedSeriesRequiredPackages, // Ensure normalized
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      } as Series;
      
      // Log series data for debugging
      console.log('📺 Series loaded:', {
        seriesId: seriesData.id,
        title: seriesData.title,
        rawRequiredPackages: data.requiredPackages,
        normalizedRequiredPackages: seriesData.requiredPackages,
        totalSeasons: seriesData.seasons.length,
        totalEpisodes: seriesData.seasons.reduce((sum, s) => sum + (s.episodes?.length || 0), 0),
        firstEpisodeRequiredPackages: seriesData.seasons[0]?.episodes?.[0]?.requiredPackages || []
      });
      
      return seriesData;
    }
    return null;
  } catch (error) {
    console.error('Error fetching series:', error);
    return null;
  }
};

export const getEpisodeById = async (episodeId: string): Promise<Episode | null> => {
  try {
    const docRef = doc(db, 'episodes', episodeId);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      
      // Get parent series to inherit subscription requirements
      const seriesRef = doc(db, 'series', data.seriesId);
      const seriesSnap = await getDoc(seriesRef);
      
      if (seriesSnap.exists()) {
        const seriesData = seriesSnap.data();
        return {
          ...data,
          id: docSnap.id,
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate(),
          // Inherit subscription requirements from parent series
          requiredPackages: seriesData.requiredPackages || [],
          isAdult: seriesData.isAdult || false,
        } as Episode;
      }
      
      return {
        ...data,
        id: docSnap.id,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      } as Episode;
    }
    return null;
  } catch (error) {
    console.error('Error fetching episode:', error);
    return null;
  }
};

export const incrementSeriesViews = async (seriesId: string): Promise<void> => {
  try {
    const seriesRef = doc(db, 'series', seriesId);
    await updateDoc(seriesRef, {
      views: increment(1)
    });
  } catch (error) {
    console.error('Error incrementing series views:', error);
  }
};

export const incrementEpisodeViews = async (episodeId: string): Promise<void> => {
  try {
    const episodeRef = doc(db, 'episodes', episodeId);
    await updateDoc(episodeRef, {
      views: increment(1)
    });
  } catch (error) {
    console.error('Error incrementing episode views:', error);
  }
};

// Stories
export const getStories = async (isAdult: boolean = false, requiredPackages?: SubscriptionPackage[]): Promise<Story[]> => {
  try {
    // Simplified query to avoid composite index requirements
    let q = query(
      collection(db, 'stories'),
      where('isActive', '==', true),
      where('isAdult', '==', isAdult)
    );

    const querySnapshot = await getDocs(q);
    const stories = querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(),
      updatedAt: doc.data().updatedAt?.toDate ? doc.data().updatedAt.toDate() : new Date(),
    })) as Story[];

    // Sort in memory to avoid index requirement
    return stories.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error fetching stories:', error);
    return [];
  }
};

export const getStoryById = async (id: string): Promise<Story | null> => {
  try {
    const docRef = doc(db, 'stories', id);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        ...data,
        id: docSnap.id,
        createdAt: data.createdAt.toDate(),
        updatedAt: data.updatedAt.toDate(),
      } as Story;
    }
    return null;
  } catch (error) {
    console.error('Error fetching story:', error);
    return null;
  }
};

export const incrementStoryViews = async (storyId: string): Promise<void> => {
  try {
    const storyRef = doc(db, 'stories', storyId);
    await updateDoc(storyRef, {
      views: increment(1)
    });
  } catch (error) {
    console.error('Error incrementing story views:', error);
  }
};

// Search functionality
export const searchContent = async (
  query: string, 
  contentType: 'movies' | 'series' | 'stories' | 'all' = 'all',
  isAdult: boolean = false
): Promise<{
  movies: Movie[];
  series: Series[];
  stories: Story[];
}> => {
  try {
    const results = {
      movies: [] as Movie[],
      series: [] as Series[],
      stories: [] as Story[]
    };

    const searchTerm = query.toLowerCase();

    if (contentType === 'movies' || contentType === 'all') {
      const movies = await getMovies(isAdult);
      results.movies = movies.filter(movie => 
        movie.title.toLowerCase().includes(searchTerm) ||
        movie.description.toLowerCase().includes(searchTerm) ||
        movie.genre.some(g => g.toLowerCase().includes(searchTerm)) ||
        movie.cast.some(c => c.toLowerCase().includes(searchTerm))
      );
    }

    if (contentType === 'series' || contentType === 'all') {
      const series = await getSeries(isAdult);
      results.series = series.filter(s => 
        s.title.toLowerCase().includes(searchTerm) ||
        s.description.toLowerCase().includes(searchTerm) ||
        s.genre.some(g => g.toLowerCase().includes(searchTerm)) ||
        s.cast.some(c => c.toLowerCase().includes(searchTerm))
      );
    }

    if (contentType === 'stories' || contentType === 'all') {
      const stories = await getStories(isAdult);
      results.stories = stories.filter(story => 
        story.title.toLowerCase().includes(searchTerm) ||
        story.content.toLowerCase().includes(searchTerm) ||
        story.author.toLowerCase().includes(searchTerm) ||
        story.genre.some(g => g.toLowerCase().includes(searchTerm))
      );
    }

    return results;
  } catch (error) {
    console.error('Error searching content:', error);
    return { movies: [], series: [], stories: [] };
  }
};

// Featured content
export const getFeaturedContent = async (isAdult: boolean = false): Promise<{
  movies: Movie[];
  series: Series[];
  stories: Story[];
}> => {
  try {
    const [movies, series, stories] = await Promise.all([
      getMovies(isAdult),
      getSeries(isAdult),
      getStories(isAdult)
    ]);

    return {
      movies: movies.slice(0, 10),
      series: series.slice(0, 10),
      stories: stories.slice(0, 10)
    };
  } catch (error) {
    console.error('Error fetching featured content:', error);
    return { movies: [], series: [], stories: [] };
  }
};

// Content by genre
export const getContentByGenre = async (
  genre: string, 
  isAdult: boolean = false
): Promise<{
  movies: Movie[];
  series: Series[];
  stories: Story[];
}> => {
  try {
    const [movies, series, stories] = await Promise.all([
      getMovies(isAdult),
      getSeries(isAdult),
      getStories(isAdult)
    ]);

    return {
      movies: movies.filter(m => m.genre.includes(genre)),
      series: series.filter(s => s.genre.includes(genre)),
      stories: stories.filter(st => st.genre.includes(genre))
    };
  } catch (error) {
    console.error('Error fetching content by genre:', error);
    return { movies: [], series: [], stories: [] };
  }
};

// Check content access
export const checkContentAccess = (
  user: User | null,
  requiredPackages: SubscriptionPackage[]
): { hasAccess: boolean; messageKey?: string } => {
  if (!user) {
    return { hasAccess: false, messageKey: 'loginRequired' };
  }

  // Use the same access logic from subscriptions.ts which handles package hierarchy
  // Higher packages grant access to lower packages (e.g., ALMASI grants access to FEDHA, CHUMA, DHAHABU)
  const hasAccess = hasAccessToContent(user, requiredPackages);

  if (!hasAccess) {
    const now = new Date();
    const activeSubscriptions = (user.subscriptionHistory || []).filter(sub => {
      const endDate = sub.endDate instanceof Date ? sub.endDate : new Date(sub.endDate);
      return sub.isActive && endDate > now;
    });

    if (user.subscription && user.subscription.isActive) {
      const currentEndDate = user.subscription.endDate instanceof Date 
        ? user.subscription.endDate 
        : new Date(user.subscription.endDate);
      if (currentEndDate > now) {
        const alreadyIncluded = activeSubscriptions.some(sub => 
          sub.id === user.subscription?.id
        );
        if (!alreadyIncluded) {
          activeSubscriptions.push(user.subscription);
        }
      }
    }

    if (activeSubscriptions.length === 0) {
      return { hasAccess: false, messageKey: 'pleaseSubscribe' };
    }

    return { hasAccess: false, messageKey: 'subscriptionRequired' };
  }

  return { hasAccess: true };
};

// Real-time content updates
export const subscribeToContentUpdates = (
  contentType: 'movies' | 'series' | 'stories',
  callback: (content: any[]) => void,
  isAdult: boolean = false
) => {
  const q = query(
    collection(db, contentType),
    where('isActive', '==', true),
    where('isAdult', '==', isAdult)
  );

  return onSnapshot(q, (querySnapshot) => {
    const content = querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id,
      createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : new Date(),
      updatedAt: doc.data().updatedAt?.toDate ? doc.data().updatedAt.toDate() : new Date(),
      ...(doc.data().releaseDate && { releaseDate: doc.data().releaseDate.toDate() })
    }));
    
    // Sort in memory to avoid index requirement
    const sortedContent = content.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    callback(sortedContent);
  });
};
