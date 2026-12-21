import { useTranslation } from 'react-i18next';
import { AmbientBackground } from '@nimiplatform/kit/ui';
import { ShellLayout } from './app-shell/shell-layout.js';
import { useNimiShell } from './nimi-shell-context.js';
import { inscapeMountKey } from './nimi-shell-state.ts';
import { ProductArea } from './routes/product-area.js';

export function App() {
  const { t } = useTranslation();
  const { scope, viewKey, accountId, error } = useNimiShell();
  if (!scope || !viewKey) {
    return (
      <AmbientBackground variant="mesh" className="flex h-screen w-screen items-center justify-center">
        {error ? (
          <div role="alert" className="max-w-md space-y-3 px-6 text-center">
            <p>{t('Shell.startFailed')}</p>
            <details><summary>{t('Runtime.technicalDetails')}</summary>{error}</details>
            <button type="button" className="button button-secondary" onClick={() => window.location.reload()}>
              {t('Runtime.retry')}
            </button>
          </div>
        ) : <p role="status">{t('Shell.loading')}</p>}
      </AmbientBackground>
    );
  }
  return (
    <ShellLayout>
      <ProductArea key={inscapeMountKey(accountId, viewKey)} scope={scope} />
    </ShellLayout>
  );
}
