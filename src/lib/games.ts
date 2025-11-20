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
import { Game, GameAccess } from '@/types';

// Games Management Functions

export const addGame = async (gameData: Omit<Game, 'id' | 'createdAt' | 'updatedAt' | 'views'>) => {
  try {
    const docRef = await addDoc(collection(db, 'games'), {
      ...gameData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      views: 0,
      isActive: true
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding game:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const updateGame = async (gameId: string, gameData: Partial<Game>) => {
  try {
    const gameRef = doc(db, 'games', gameId);
    await updateDoc(gameRef, {
      ...gameData,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    console.error('Error updating game:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const deleteGame = async (gameId: string) => {
  try {
    await deleteDoc(doc(db, 'games', gameId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting game:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const getGames = async () => {
  try {
    const q = query(collection(db, 'games'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    const games = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        searchKeywords: Array.isArray(data.searchKeywords) ? data.searchKeywords : [],
        genre: Array.isArray(data.genre) ? data.genre : [],
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
      } as Game;
    });
    return { success: true, data: games };
  } catch (error) {
    console.error('Error getting games:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const getActiveGames = async () => {
  try {
    // Query all games and filter active ones in memory to avoid index requirement
    const q = query(collection(db, 'games'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    const games = querySnapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          searchKeywords: Array.isArray(data.searchKeywords) ? data.searchKeywords : [],
          genre: Array.isArray(data.genre) ? data.genre : [],
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
        } as Game;
      })
      .filter(game => game.isActive); // Filter active games in memory
    return { success: true, data: games };
  } catch (error) {
    console.error('Error getting active games:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const getGameById = async (gameId: string) => {
  try {
    const gameRef = doc(db, 'games', gameId);
    const gameDoc = await getDoc(gameRef);
    
    if (!gameDoc.exists()) {
      return { success: false, error: 'Game not found', data: null };
    }
    
    const data = gameDoc.data();
    const game = {
      id: gameDoc.id,
      ...data,
      searchKeywords: Array.isArray(data.searchKeywords) ? data.searchKeywords : [],
      genre: Array.isArray(data.genre) ? data.genre : [],
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
      updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
    } as Game;
    
    return { success: true, data: game };
  } catch (error) {
    console.error('Error getting game:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: null };
  }
};

export const subscribeToGames = (callback: (games: Game[]) => void) => {
  const q = query(collection(db, 'games'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const games = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        searchKeywords: Array.isArray(data.searchKeywords) ? data.searchKeywords : [],
        genre: Array.isArray(data.genre) ? data.genre : [],
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
      } as Game;
    });
    callback(games);
  });
};

export const subscribeToActiveGames = (callback: (games: Game[]) => void) => {
  // Query all games and filter active ones in memory to avoid index requirement
  const q = query(collection(db, 'games'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const games = querySnapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          searchKeywords: Array.isArray(data.searchKeywords) ? data.searchKeywords : [],
          genre: Array.isArray(data.genre) ? data.genre : [],
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date()
        } as Game;
      })
      .filter(game => game.isActive); // Filter active games in memory
    callback(games);
  });
};

// Increment game views
export const incrementGameViews = async (gameId: string) => {
  try {
    const gameRef = doc(db, 'games', gameId);
    const gameDoc = await getDoc(gameRef);
    
    if (gameDoc.exists()) {
      const currentViews = gameDoc.data().views || 0;
      await updateDoc(gameRef, {
        views: currentViews + 1
      });
    }
  } catch (error) {
    console.error('Error incrementing game views:', error);
  }
};

// Game Access Management
export const createGameAccess = async (
  userId: string,
  gameId: string,
  paymentId: string,
  durationDays: number
): Promise<{ success: boolean; id?: string; error?: string }> => {
  try {
    const now = new Date();
    const endDate = new Date(now.getTime() + (durationDays * 24 * 60 * 60 * 1000));
    
    const accessData: Omit<GameAccess, 'id'> = {
      userId,
      gameId,
      paymentId,
      startDate: now,
      endDate,
      isActive: true,
      createdAt: now
    };
    
    const docRef = await addDoc(collection(db, 'gameAccesses'), {
      ...accessData,
      startDate: Timestamp.fromDate(accessData.startDate),
      endDate: Timestamp.fromDate(accessData.endDate),
      createdAt: Timestamp.fromDate(accessData.createdAt)
    });
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error creating game access:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

export const getUserGameAccesses = async (userId: string): Promise<{ success: boolean; data: GameAccess[]; error?: string }> => {
  try {
    const q = query(
      collection(db, 'gameAccesses'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    const accesses = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(),
        endDate: data.endDate?.toDate ? data.endDate.toDate() : new Date(),
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date()
      } as GameAccess;
    });
    
    // Update active status based on end date
    const now = new Date();
    accesses.forEach(access => {
      if (access.endDate < now) {
        access.isActive = false;
      }
    });
    
    return { success: true, data: accesses };
  } catch (error) {
    console.error('Error getting user game accesses:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: [] };
  }
};

export const getUserGameAccess = async (userId: string, gameId: string): Promise<{ success: boolean; data: GameAccess | null; error?: string }> => {
  try {
    const q = query(
      collection(db, 'gameAccesses'),
      where('userId', '==', userId),
      where('gameId', '==', gameId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return { success: true, data: null };
    }
    
    // Get the most recent access
    const accessDoc = querySnapshot.docs[0];
    const data = accessDoc.data();
    const access = {
      id: accessDoc.id,
      ...data,
      startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(),
      endDate: data.endDate?.toDate ? data.endDate.toDate() : new Date(),
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date()
    } as GameAccess;
    
    // Check if access is still active
    const now = new Date();
    if (access.endDate < now) {
      access.isActive = false;
      // Update in database
      await updateDoc(doc(db, 'gameAccesses', access.id), {
        isActive: false
      });
    }
    
    return { success: true, data: access };
  } catch (error) {
    console.error('Error getting user game access:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error', data: null };
  }
};

export const subscribeToUserGameAccesses = (userId: string, callback: (accesses: GameAccess[]) => void) => {
  const q = query(
    collection(db, 'gameAccesses'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (querySnapshot) => {
    const accesses = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(),
        endDate: data.endDate?.toDate ? data.endDate.toDate() : new Date(),
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date()
      } as GameAccess;
    });
    
    // Update active status
    const now = new Date();
    accesses.forEach(access => {
      if (access.endDate < now) {
        access.isActive = false;
      }
    });
    
    callback(accesses);
  });
};

