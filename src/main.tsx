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
