import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {AppErrorBoundary} from './components/AppErrorBoundary.tsx';
import {installSpeechSynthesisUnlock} from './utils/speechVoiceEngine.ts';
import './hooks/usePWAInstall.ts';
import './index.css';

if (typeof window !== 'undefined' && 'CSS' in window && 'registerProperty' in window.CSS) {
  ['--beam-angle', '--angle', '--border-angle'].forEach((propName) => {
    try {
      window.CSS.registerProperty({
        name: propName,
        syntax: '<angle>',
        inherits: false,
        initialValue: '0deg',
      });
    } catch {
      // Already registered
    }
  });
}

installSpeechSynthesisUnlock();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);