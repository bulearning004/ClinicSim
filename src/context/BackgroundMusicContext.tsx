import React, { createContext, useContext } from 'react';
import {
  BackgroundMusicController,
  useBackgroundMusicController,
} from '../hooks/useMenuMusic.js';

const BackgroundMusicContext = createContext<BackgroundMusicController | null>(null);

export const BackgroundMusicProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const controller = useBackgroundMusicController();
  return (
    <BackgroundMusicContext.Provider value={controller}>
      {children}
    </BackgroundMusicContext.Provider>
  );
};

export function useBackgroundMusic(): BackgroundMusicController {
  const ctx = useContext(BackgroundMusicContext);
  if (!ctx) {
    throw new Error('useBackgroundMusic must be used within a BackgroundMusicProvider');
  }
  return ctx;
}
