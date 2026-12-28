import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Let the login render immediately in the system font while the web fonts load.
const fonts = document.querySelector<HTMLLinkElement>('#album-fonts');
if (fonts) fonts.rel = 'stylesheet';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
