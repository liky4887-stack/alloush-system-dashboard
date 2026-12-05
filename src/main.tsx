import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from '@/i18n';
import './index.css';
import './variants/variants.css';
import './variants/diagrams/diagrams.css';
import { VARIANT } from '@/variants/variant';

if (VARIANT === 'o') document.documentElement.dataset.brand = 'o';
else if (VARIANT === 'c') { document.documentElement.dataset.variant = 'c'; document.documentElement.dataset.brand = 'o'; } // hybrid: original navy/amber theme
else if (VARIANT) document.documentElement.dataset.variant = VARIANT;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>
);
