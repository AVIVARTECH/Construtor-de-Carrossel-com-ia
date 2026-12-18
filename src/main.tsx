import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { StudioErrorBoundary } from './components/ErrorBoundary.tsx';
import { FirebaseProvider } from './contexts/FirebaseAuthContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StudioErrorBoundary>
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </StudioErrorBoundary>
);

if (typeof window !== 'undefined') {
  const win = window as Window & {
    __MAESTRO_DOWNLOAD_BRIDGE_INSTALLED__?: boolean;
    AndroidDownloadBridge?: {
      saveBase64File?: (filename: string, mimeType: string, base64Data: string) => void;
    };
  };

  if (
    !win.__MAESTRO_DOWNLOAD_BRIDGE_INSTALLED__ &&
    win.AndroidDownloadBridge &&
    typeof win.AndroidDownloadBridge.saveBase64File === 'function'
  ) {
    win.__MAESTRO_DOWNLOAD_BRIDGE_INSTALLED__ = true;
    const origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      const dl = this.getAttribute('download');
      const href = this.getAttribute('href') || '';
      if (dl && (href.startsWith('blob:') || href.startsWith('data:'))) {
        try {
          if (href.startsWith('data:')) {
            const parts = href.split(',');
            const mimeMatch = parts[0].match(/data:([^;]+);/);
            const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
            win.AndroidDownloadBridge?.saveBase64File?.(dl, mime, parts[1] || '');
            return;
          }
          fetch(href)
            .then((r) => r.blob())
            .then((blob) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const res = String(reader.result || '');
                const b64 = res.includes(',') ? res.split(',')[1] : '';
                win.AndroidDownloadBridge?.saveBase64File?.(
                  dl,
                  blob.type || 'application/octet-stream',
                  b64
                );
              };
              reader.readAsDataURL(blob);
            });
          return;
        } catch {
          // Fall through to native click
        }
      }
      return origClick.apply(this);
    };
  }

  if (
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' || window.location.hostname === 'localhost') &&
    window.location.hostname !== 'appassets.androidplatform.net'
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    });
  }
}
