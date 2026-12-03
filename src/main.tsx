import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { BackgroundMusicProvider } from './context/BackgroundMusicContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BackgroundMusicProvider>
      <App />
    </BackgroundMusicProvider>
  </StrictMode>
);
