import { useTranslation } from 'react-i18next';
import { AmbientBackground } from '@nimiplatform/kit/ui';
import { ShellLayout } from './app-shell/shell-layout.js';
import { useNimiShell } from './nimi-shell-context.js';
import { ProductArea } from './routes/product-area.js';

export function App() {
  const { t } = useTranslation();
  const { shell, ready, snapshot, scope, viewKey, error } = useNimiShell();

  if (!scope || !viewKey) {
    const checking =
      !ready
      || snapshot?.identity.status === 'checking'
      || snapshot?.runtime.status === 'connecting';
    if (checking && !error) {
      return (
        <AmbientBackground variant="mesh" className="flex h-screen w-screen items-center justify-center">
          <div className="space-y-4 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-gray-700" />
            <p className="text-gray-500">{t('Shell.loading')}</p>
          </div>
        </AmbientBackground>
      );
    }

    const accountRequired = snapshot?.identity.status === 'signed-out';
    return (
      <AmbientBackground variant="mesh" className="flex h-screen w-screen items-center justify-center">
        <div className="max-w-md space-y-4 px-6 text-center">
          <h1 className="text-xl font-semibold">
            {t(accountRequired ? 'Runtime.accountRequiredTitle' : 'Runtime.unavailableTitle')}
          </h1>
          <p className="text-sm opacity-70">
            {t(accountRequired ? 'Runtime.accountRequiredBody' : 'Runtime.unavailableBody')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {shell?.session && (
              <button
                type="button"
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm text-white"
                onClick={() => void shell.session?.recheck()}
              >
                {t('Runtime.retry')}
              </button>
            )}
            <nimi-status-pill variant="compact" align="end" />
          </div>
          {(snapshot?.issue || error) && (
            <details className="text-left text-xs opacity-60">
              <summary>{t('Runtime.technicalDetails')}</summary>
              {snapshot?.issue?.message && <p className="mt-2 break-words">{snapshot.issue.message}</p>}
              {snapshot?.issue?.reasonCode && <code className="mt-1 block break-words">{snapshot.issue.reasonCode}</code>}
              {snapshot?.issue?.actionHint && <code className="mt-1 block break-words">{snapshot.issue.actionHint}</code>}
              {!snapshot?.issue && error && <p className="mt-2 break-words">{error}</p>}
            </details>
          )}
        </div>
      </AmbientBackground>
    );
  }

  return (
    <ShellLayout>
      <ProductArea key={viewKey} scope={scope} />
    </ShellLayout>
  );
}
