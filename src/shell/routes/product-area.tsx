// Unified Nimi Runtime-storage boot, adult eligibility and the three product faces.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { NimiAppScope } from '@nimiplatform/app-shell';
import { SaveRecovery } from '../../product/components/interaction.tsx';
import {
  RuntimeStoragePersistenceAdapter,
  type InscapeStorageScopeSource,
} from '../persistence/runtime-storage-persistence-adapter.ts';
import type { PersistenceClient } from '../../product/persistence/persistence-client.ts';
import {
  InscapeStoreProvider,
  useInscapeStore,
} from '../../product/state/inscape-store-provider.tsx';
import { InscapeShell } from '../../product/shell/inscape-shell.tsx';
import { FirstRunGate } from '../../product/first-run/first-run-gate.tsx';
import { SpaceRecovery } from '../../product/settings/space-recovery.tsx';
import { AgeReviewDialog } from '../../product/privacy/age-review-dialog.tsx';
import { usePersistedInscapeLocaleSync } from '../../product/settings/language-switch.tsx';
import { InscapeSettingsProvider } from '../../product/settings/settings-context.tsx';
import { ensureLocalAIConfig, InscapeRuntimeSettingsSection } from '../ai/inscape-ai-config.tsx';
import { setInscapeNimiClient } from '../infra/inscape-nimi-client.ts';
import { describeError, logRendererEvent } from '../infra/renderer-log.ts';
import { useNimiShell } from '../nimi-shell-context.tsx';

function createPersistenceClient(scope: InscapeStorageScopeSource): PersistenceClient {
  return new RuntimeStoragePersistenceAdapter(scope);
}

export function ProductArea({ scope }: { readonly scope: NimiAppScope }) {
  return <ProductAreaWithPersistence scope={scope} />;
}

function ProductAreaWithPersistence({ scope }: { readonly scope: NimiAppScope }) {
  const { shell, isWeb } = useNimiShell();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const scopeRef = useRef(scope);
  scopeRef.current = scope;

  useEffect(() => {
    setInscapeNimiClient(scope.client);
    void ensureLocalAIConfig(scope)
      .then(() => shell?.refreshSlots())
      .catch((error) => {
        if (scope.signal.aborted) return;
        logRendererEvent({
          level: 'warn',
          area: 'ai-config',
          message: 'action:ensure-local-ai-config-deferred',
          details: { error: describeError(error) },
        });
      });
    return () => {
      setInscapeNimiClient(null);
    };
  }, [scope, shell]);

  const persistenceClient = useMemo(
    () => createPersistenceClient(() => scopeRef.current),
    [],
  );
  const getAiClient = useCallback(() => {
    scope.signal.throwIfAborted();
    return scope.client;
  }, [scope]);

  const settingsControls = useMemo(
    () => ({
      open: settingsOpen,
      setOpen: setSettingsOpen,
      openSettings,
      isWeb,
      runtimeSettingsSlot: (
        <InscapeRuntimeSettingsSection scope={scope} onOpenModelDrawer={closeSettings} />
      ),
      accountControlSlot: <nimi-status-pill variant="compact" align="end" />,
    }),
    [settingsOpen, openSettings, closeSettings, isWeb, scope],
  );

  return (
    <InscapeSettingsProvider value={settingsControls}>
      <InscapeStoreProvider
        client={persistenceClient}
        getAiClient={getAiClient}
        aiSignal={scope.signal}
      >
        <InscapeBootGate />
        <AgeReviewDialog />
        <SaveRecovery />
      </InscapeStoreProvider>
    </InscapeSettingsProvider>
  );
}

function InscapeBootGate() {
  const { t } = useTranslation();
  const status = useInscapeStore((s) => s.status);
  const processingBlocked = useInscapeStore((s) => s.processingBlocked);
  const initialize = useInscapeStore((s) => s.initialize);
  usePersistedInscapeLocaleSync();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (status === 'quarantined') return <SpaceRecovery quarantined />;
  if (status === 'loading') {
    return <CenteredNote text={t(processingBlocked ? 'AgeGate.processingStopped' : 'Status.loading')} />;
  }
  if (status === 'error') {
    return <SpaceRecovery />;
  }
  if (status === 'first-run') {
    return <FirstRunGate />;
  }
  // @nimi-authority: rule.inscape.data-model.r007
  // Keep unrelated drafts mounted while a confirmed quarantine is being saved.
  return <>
    <div className="inscape-product" hidden={processingBlocked} inert={processingBlocked}>
      <InscapeShell />
    </div>
    {processingBlocked && <CenteredNote text={t('AgeGate.processingStopped')} />}
  </>;
}

function CenteredNote({ text }: { text: string }) {
  return (
    <div className="flex h-full items-center justify-center p-8 text-sm opacity-70">{text}</div>
  );
}
