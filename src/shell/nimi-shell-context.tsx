import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  getNimiShell,
  waitForNimiShell,
  type NimiAppScope,
  type NimiAppSessionSnapshot,
  type NimiShellElement,
  type NimiShellSlotState,
} from '@nimiplatform/app-shell';

export type InscapeShellState = {
  readonly shell: NimiShellElement | null;
  readonly ready: boolean;
  readonly snapshot: NimiAppSessionSnapshot | null;
  readonly scope: NimiAppScope | null;
  readonly viewKey: string | null;
  readonly mainSlot: NimiShellSlotState | null;
  readonly isWeb: boolean;
  readonly error: string | null;
};

const NimiShellContext = createContext<InscapeShellState | null>(null);

function detectWebCarrier(shell: NimiShellElement | null): boolean {
  if (!shell) return false;
  const carrier = shell.bootstrap.carrier;
  if (carrier === 'hosted-web') return true;
  if (carrier === 'managed-web' || carrier === 'native') return false;
  if (shell.session?.account.kind === 'app-session') return true;
  return Boolean(shell.bootstrap.clientId);
}

function resolveViewKey(
  snapshot: NimiAppSessionSnapshot | null,
  scope: NimiAppScope | null,
): string | null {
  return snapshot?.webView?.viewKey ?? scope?.viewKey ?? null;
}

export function NimiShellProvider({ children }: { readonly children: ReactNode }) {
  const [shell, setShell] = useState<NimiShellElement | null>(() => {
    const existing = getNimiShell();
    return existing?.ready ? existing : null;
  });
  const [snapshot, setSnapshot] = useState<NimiAppSessionSnapshot | null>(
    () => shell?.snapshot ?? null,
  );
  const [scope, setScope] = useState<NimiAppScope | null>(() => shell?.scope ?? null);
  const [viewKey, setViewKey] = useState<string | null>(() =>
    resolveViewKey(shell?.snapshot ?? null, shell?.scope ?? null),
  );
  const [mainSlot, setMainSlot] = useState<NimiShellSlotState | null>(
    () => shell?.getSlotState('main') ?? null,
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let activeShell: NimiShellElement | null = null;

    const syncFromShell = (target: NimiShellElement) => {
      const nextSnapshot = target.snapshot;
      const nextScope = target.scope;
      const nextViewKey = resolveViewKey(nextSnapshot, nextScope);
      setSnapshot(nextSnapshot);
      setViewKey(nextViewKey);
      setScope((previous) => {
        if (nextScope) return nextScope;
        if (nextViewKey && previous && nextSnapshot.webView?.viewKey === nextViewKey) {
          return previous;
        }
        return null;
      });
      setMainSlot(target.getSlotState('main'));
    };

    const onScopeChange = (
      event: CustomEvent<{ readonly scope: NimiAppScope | null; readonly viewKey: string | null }>,
    ) => {
      const nextScope = event.detail.scope;
      const nextViewKey = event.detail.viewKey;
      setViewKey(nextViewKey);
      setScope((previous) => {
        if (nextScope) return nextScope;
        if (nextViewKey && previous && activeShell?.snapshot.webView?.viewKey === nextViewKey) {
          return previous;
        }
        return null;
      });
      if (activeShell) {
        setMainSlot(activeShell.getSlotState('main'));
      }
    };

    const onStateChange = (event: CustomEvent<{ readonly snapshot: NimiAppSessionSnapshot }>) => {
      const nextSnapshot = event.detail.snapshot;
      const nextScope =
        nextSnapshot.runtime.status === 'connected'
          ? nextSnapshot.runtime.scope
          : nextSnapshot.webView?.scope ?? null;
      const nextViewKey = resolveViewKey(nextSnapshot, nextScope);
      setSnapshot(nextSnapshot);
      setViewKey(nextViewKey);
      setScope((previous) => {
        if (nextScope) return nextScope;
        if (nextViewKey && previous && nextSnapshot.webView?.viewKey === nextViewKey) {
          return previous;
        }
        return null;
      });
    };

    const onSlotChange = (
      event: CustomEvent<{ readonly slotId: string; readonly slot: NimiShellSlotState }>,
    ) => {
      if (event.detail.slotId === 'main') {
        setMainSlot(event.detail.slot);
      }
    };

    const attach = (target: NimiShellElement) => {
      if (controller.signal.aborted) return;
      activeShell = target;
      setShell(target);
      setError(null);
      syncFromShell(target);
      target.addEventListener('nimi:scope-change', onScopeChange);
      target.addEventListener('nimi:state-change', onStateChange);
      target.addEventListener('nimi:slot-change', onSlotChange);
    };

    const existing = getNimiShell();
    if (existing?.ready) {
      attach(existing);
    } else {
      void waitForNimiShell({ signal: controller.signal })
        .then(attach)
        .catch((err) => {
          if (controller.signal.aborted) return;
          setError(err instanceof Error ? err.message : String(err));
        });
    }

    return () => {
      controller.abort();
      if (activeShell) {
        activeShell.removeEventListener('nimi:scope-change', onScopeChange);
        activeShell.removeEventListener('nimi:state-change', onStateChange);
        activeShell.removeEventListener('nimi:slot-change', onSlotChange);
      }
    };
  }, []);

  const isWeb = detectWebCarrier(shell);
  const value = useMemo<InscapeShellState>(
    () => ({
      shell,
      ready: shell !== null,
      snapshot,
      scope,
      viewKey,
      mainSlot,
      isWeb,
      error,
    }),
    [shell, snapshot, scope, viewKey, mainSlot, isWeb, error],
  );

  return <NimiShellContext.Provider value={value}>{children}</NimiShellContext.Provider>;
}

export function useNimiShell(): InscapeShellState {
  const value = useContext(NimiShellContext);
  if (!value) {
    throw new Error('useNimiShell must be used inside NimiShellProvider');
  }
  return value;
}
