import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getNimiShell, waitForNimiShell, type NimiAppScope, type NimiShellElement } from '@nimiplatform/app-shell';

type InscapeShellState = {
  readonly scope: NimiAppScope | null;
  readonly viewKey: string | null;
  readonly isWeb: boolean;
  readonly error: string | null;
};

const initial: InscapeShellState = { scope: null, viewKey: null, isWeb: false, error: null };
const NimiShellContext = createContext<InscapeShellState | null>(null);

function readView(shell: NimiShellElement, previous: InscapeShellState): InscapeShellState {
  const snapshot = shell.snapshot;
  if (snapshot.pendingRevocation || snapshot.identity.status !== 'signed-in') return initial;
  const web = snapshot.webView;
  const scope = shell.scope;
  const viewKey = web?.viewKey ?? scope?.viewKey ?? null;
  if (!viewKey) return initial;
  // During a retained disconnect the old signal is aborted. It keeps the store
  // mounted while preventing both storage writes and new AI requests.
  if (!scope && web && previous.viewKey === web.viewKey) return previous;
  return { scope, viewKey, isWeb: web !== null, error: null };
}

export function NimiShellProvider({ children }: { readonly children: ReactNode }) {
  const [view, setView] = useState(initial);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const attach = (shell: NimiShellElement) => {
      if (signal.aborted) return;
      const sync = () => setView(previous => readView(shell, previous));
      shell.addEventListener('nimi:state-change', sync, { signal });
      shell.addEventListener('nimi:scope-change', sync, { signal });
      shell.addEventListener('nimi:revoked', () => setView(initial), { signal });
      sync();
    };
    const shell = getNimiShell();
    if (shell?.ready) attach(shell);
    else void waitForNimiShell({ signal }).then(attach).catch((error: unknown) => {
      if (!signal.aborted) setView({ ...initial, error: error instanceof Error ? error.message : String(error) });
    });
    return () => controller.abort();
  }, []);

  return <NimiShellContext.Provider value={view}>{children}</NimiShellContext.Provider>;
}

export function useNimiShell(): InscapeShellState {
  const value = useContext(NimiShellContext);
  if (!value) throw new Error('useNimiShell must be used inside NimiShellProvider');
  return value;
}
