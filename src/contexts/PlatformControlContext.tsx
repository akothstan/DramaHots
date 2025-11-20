'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onSnapshot, doc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  AdminToggleKey,
  AdminToggleSettings,
  DEFAULT_ADMIN_TOGGLE_SETTINGS
} from '@/lib/admin-settings';

type PlatformControlContextValue = {
  toggles: AdminToggleSettings;
  loading: boolean;
  lastUpdated: Date | null;
  updatedBy: string | null;
  error: string | null;
  isToggleSaving: (key: AdminToggleKey) => boolean;
  setToggleSaving: (key: AdminToggleKey | null) => void;
};

const PlatformControlContext = createContext<PlatformControlContextValue | undefined>(undefined);

interface PlatformControlProviderProps {
  children: React.ReactNode;
}

const platformControlDocRef = doc(db, 'adminConfig', 'toggleControls');

export function PlatformControlProvider({ children }: PlatformControlProviderProps) {
  const [toggles, setToggles] = useState<AdminToggleSettings>(DEFAULT_ADMIN_TOGGLE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [updatedBy, setUpdatedBy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingToggleKey, setSavingToggleKey] = useState<AdminToggleKey | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      platformControlDocRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const nextValues = { ...DEFAULT_ADMIN_TOGGLE_SETTINGS };

          (Object.keys(nextValues) as AdminToggleKey[]).forEach((key) => {
            if (typeof data[key] === 'boolean') {
              nextValues[key] = data[key] as boolean;
            }
          });

          setToggles(nextValues);
          setLastUpdated(data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null);
          setUpdatedBy(typeof data.updatedBy === 'string' ? data.updatedBy : null);
        } else {
          setToggles(DEFAULT_ADMIN_TOGGLE_SETTINGS);
          setLastUpdated(null);
          setUpdatedBy(null);
        }
        setError(null);
        setLoading(false);
      },
      (snapshotError) => {
        console.error('PlatformControlProvider: failed to subscribe to toggles', snapshotError);
        setError('Failed to load platform controls. Some features may be unavailable.');
        setToggles(DEFAULT_ADMIN_TOGGLE_SETTINGS);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const contextValue = useMemo<PlatformControlContextValue>(
    () => ({
      toggles,
      loading,
      lastUpdated,
      updatedBy,
      error,
      isToggleSaving: (key: AdminToggleKey) => savingToggleKey === key,
      setToggleSaving: setSavingToggleKey
    }),
    [toggles, loading, lastUpdated, updatedBy, error, savingToggleKey]
  );

  return (
    <PlatformControlContext.Provider value={contextValue}>
      {children}
    </PlatformControlContext.Provider>
  );
}

export function usePlatformControls(): PlatformControlContextValue {
  const context = useContext(PlatformControlContext);
  if (!context) {
    throw new Error('usePlatformControls must be used within a PlatformControlProvider');
  }
  return context;
}


