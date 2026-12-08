import React from 'react';
import { createRoot } from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import { NimiThemeProvider, NimiToaster, TooltipProvider } from '@nimiplatform/kit/ui';
import { App } from './App.js';
import { i18n } from './i18n/index.js';
import { installInscapeGlobalErrorLogging } from './infra/renderer-log.js';
import { NimiShellProvider } from './nimi-shell-context.js';
import '../styles.css';

export function mountInscape() {
  installInscapeGlobalErrorLogging();
  const root = createRoot(document.getElementById('root') as HTMLElement);
  root.render(
    <React.StrictMode>
      <I18nextProvider i18n={i18n}>
        <NimiThemeProvider defaultScheme="light">
          <TooltipProvider>
            <NimiShellProvider>
              <App />
            </NimiShellProvider>
            <NimiToaster />
          </TooltipProvider>
        </NimiThemeProvider>
      </I18nextProvider>
    </React.StrictMode>,
  );
  return () => {
    root.unmount();
  };
}
