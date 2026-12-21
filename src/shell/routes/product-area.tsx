// Unified Nimi Runtime-storage boot, adult eligibility and the three product faces.

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { requireNimiRuntime, type NimiAppScope } from '@nimiplatform/app-shell';
import { SaveRecovery } from '../../product/components/interaction.tsx';
import { INSCAPE_MAIN_SLOT_ID } from '../ai/inscape-runtime-ai-client.ts';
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
import { useNimiShell } from '../nimi-shell-context.tsx';

function createPersistenceClient(scope: InscapeStorageScopeSource): PersistenceClient {
  return new RuntimeStoragePersistenceAdapter(scope);
}

export function ProductArea({ scope }: { readonly scope: NimiAppScope }) {
  const scopeRef = useRef(scope);
  scopeRef.current = scope;

  const persistenceClient = useMemo(
    () => createPersistenceClient(() => scopeRef.current),
    [],
  );
  const getAiClient = useCallback(() => {
    scope.signal.throwIfAborted();
    return scope.client;
  }, [scope]);
  const ensureAiRuntime = useCallback(
    () => requireNimiRuntime({ action: 'ai', slotId: INSCAPE_MAIN_SLOT_ID }),
    [],
  );

  return (
    <InscapeStoreProvider
      client={persistenceClient}
      getAiClient={getAiClient}
      ensureAiRuntime={ensureAiRuntime}
      aiSignal={scope.signal}
    >
      <InscapeBootGate />
      <AgeReviewDialog />
      <SaveRecovery />
    </InscapeStoreProvider>
  );
}

function InscapeBootGate() {
  const { isWeb } = useNimiShell();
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
    return <FirstRunGate isWeb={isWeb} />;
  }
  // @nimi-authority: rule.inscape.data-model.r007
  // Keep unrelated drafts mounted while a confirmed quarantine is being saved.
  return <>
    <div className="inscape-product" hidden={processingBlocked} inert={processingBlocked}>
      <InscapeShell isWeb={isWeb} />
    </div>
    {processingBlocked && <CenteredNote text={t('AgeGate.processingStopped')} />}
  </>;
}

function CenteredNote({ text }: { text: string }) {
  return (
    <div className="flex h-full items-center justify-center p-8 text-sm opacity-70">{text}</div>
  );
}
