import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './i18n';
import './styles/index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Application root element was not found.');
}

const root = createRoot(rootElement);
if (
  import.meta.env.DEV &&
  ['/dev/preview', '/dev/preview/'].includes(window.location.pathname)
) {
  void import('./dev/DevPreview').then(({ DevPreview }) =>
    root.render(
      <StrictMode>
        <DevPreview />
      </StrictMode>,
    ),
  );
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
