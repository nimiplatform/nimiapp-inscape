import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { NimiAppScope } from '@nimiplatform/app-shell';
import type { NimiAIConfigSnapshot } from '@nimiplatform/sdk/ai';
import { Button } from '@nimiplatform/kit/ui';
import { useNimiShell } from '../nimi-shell-context.tsx';

export const INSCAPE_APP_ID = 'nimi.inscape';
export const INSCAPE_MAIN_SLOT_ID = 'main';
export const INSCAPE_TEXT_CAPABILITY = 'text.generate';

// @nimi-authority: rule.inscape.runtime-ai.r002
export async function ensureLocalAIConfig(scope: NimiAppScope): Promise<void> {
  if (scope.signal.aborted) return;
  const current = await scope.client.aiConfig.get({ slotId: INSCAPE_MAIN_SLOT_ID });
  if (scope.signal.aborted) return;
  const existing = current.config?.capabilities.find(
    (entry) => entry.capabilityContract === INSCAPE_TEXT_CAPABILITY,
  );
  if (existing?.route.oneofKind === 'local') return;
  const result = await scope.client.aiConfig.overwrite({
    slotId: INSCAPE_MAIN_SLOT_ID,
    expectedRevision: current.revision,
    capabilities: [
      {
        capabilityContract: INSCAPE_TEXT_CAPABILITY,
        requiredFeatures: [],
        route: { oneofKind: 'local', local: {} },
      },
    ],
  });
  if (result.outcome === 'conflict') throw new Error(result.reasonCode);
}

// @nimi-authority: rule.inscape.runtime-ai.r002
export function InscapeRuntimeSettingsSection({
  scope,
  onOpenModelDrawer,
}: {
  readonly scope: NimiAppScope;
  readonly onOpenModelDrawer?: () => void;
}) {
  const { t } = useTranslation();
  const { shell, snapshot: sessionSnapshot, mainSlot } = useNimiShell();
  const [snapshot, setSnapshot] = useState<NimiAIConfigSnapshot | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (scope.signal.aborted) return;
    setLoading(true);
    setLoadError(null);
    try {
      const next = await scope.client.aiConfig.get({ slotId: INSCAPE_MAIN_SLOT_ID });
      if (scope.signal.aborted) return;
      setSnapshot(next);
    } catch (error) {
      if (scope.signal.aborted) return;
      setSnapshot(undefined);
      setLoadError(error instanceof Error ? error.message : String(error || 'AIConfig read failed.'));
    } finally {
      if (!scope.signal.aborted) setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    void refresh();
  }, [refresh, mainSlot]);

  const openLocalModelDrawer = useCallback(() => {
    onOpenModelDrawer?.();
    shell?.openModelDrawer('main');
  }, [onOpenModelDrawer, shell]);

  const connected = sessionSnapshot?.runtime.status === 'connected';
  const slotState = shell?.getSlotState('main') ?? mainSlot;
  const effectiveLocalSelection = snapshot?.effectiveSelections.find(
    (entry) => entry.capabilityContract === INSCAPE_TEXT_CAPABILITY && entry.resource?.oneofKind === 'local',
  );
  const activeLocalLabel =
    (slotState?.source === 'local' && slotState.modelName ? slotState.modelName : '')
    || (effectiveLocalSelection?.resource?.oneofKind === 'local'
      ? effectiveLocalSelection.resource.local.label || effectiveLocalSelection.resource.local.loadoutRef
      : '');

  return (
    <div className="inscape-runtime-settings">
      <div className="inscape-runtime-settings__section">
        <div className="inscape-runtime-settings__header">
          <strong>{t('Settings.connectionTitle')}</strong>
          <small>{t(connected ? 'Settings.connectionActive' : 'Settings.connectionDisconnected')}</small>
        </div>
        <div className="inscape-runtime-settings__controls">
          {!connected && shell?.session && (
            <Button
              tone="secondary"
              size="sm"
              loading={sessionSnapshot?.runtime.status === 'connecting'}
              onClick={() => void shell.session?.connectRuntime()}
            >
              {t('Settings.reconnect')}
            </Button>
          )}
          <nimi-status-pill variant="compact" align="end" />
        </div>
      </div>
      <div className="inscape-runtime-settings__section">
        <div className="inscape-runtime-settings__header">
          <strong>{t('Settings.localModelTitle')}</strong>
          <small>{t('Settings.localModelNote')}</small>
        </div>
        <div className="inscape-runtime-settings__controls">
          <span onClick={() => onOpenModelDrawer?.()}>
            <nimi-model-pill slot-id="main" />
          </span>
          <Button
            tone="secondary"
            size="sm"
            disabled={!connected || !shell}
            onClick={openLocalModelDrawer}
          >
            {t('Settings.chooseLocalModel')}
          </Button>
        </div>
        {loadError ? (
          <div className="inscape-runtime-settings__slot-meta">
            <p role="alert" className="ai-error">
              {t('Settings.aiConfigError')}
            </p>
            <Button tone="secondary" size="sm" onClick={() => void refresh()}>
              {t('Runtime.retry')}
            </Button>
          </div>
        ) : (
          !loading && (
            <p className="inscape-runtime-settings__slot-meta">
              {activeLocalLabel
                ? t('Settings.localModelCurrent', { model: activeLocalLabel })
                : t('Settings.localModelUnset')}
            </p>
          )
        )}
      </div>
    </div>
  );
}
