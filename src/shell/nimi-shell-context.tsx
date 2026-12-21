import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getNimiShell, waitForNimiShell, type NimiShellElement, type NimiShellEvents } from '@nimiplatform/app-shell';
import {
  INITIAL_INSCAPE_SHELL_STATE,
  readInscapeShellState,
  reduceInscapeRevoked,
  reduceInscapeScopeChange,
  type InscapeShellState,
} from './nimi-shell-state.ts';

const NimiShellContext = createContext<InscapeShellState | null>(null);

export function NimiShellProvider({ children }: { readonly children: ReactNode }) {
  const [view, setView] = useState<InscapeShellState>(INITIAL_INSCAPE_SHELL_STATE);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const attach = (shell: NimiShellElement) => {
      if (signal.aborted) return;
      const syncState = () => setView((previous) => readInscapeShellState(shell, previous));
      const handleScopeChange = (event: NimiShellEvents['nimi:scope-change']) => {
        setView((previous) => reduceInscapeScopeChange(event.detail, shell, previous));
      };
      const handleRevoked = () => setView(reduceInscapeRevoked);
      shell.addEventListener('nimi:state-change', syncState, { signal });
      shell.addEventListener('nimi:scope-change', handleScopeChange, { signal });
      shell.addEventListener('nimi:revoked', handleRevoked, { signal });
      syncState();
    };
    const shell = getNimiShell();
    if (shell?.ready) attach(shell);
    else void waitForNimiShell({ signal }).then(attach).catch((error: unknown) => {
      if (!signal.aborted) {
        setView({
          ...INITIAL_INSCAPE_SHELL_STATE,
          error: error instanceof Error ? error.message : String(error),
        });
      }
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
