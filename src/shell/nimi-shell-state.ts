import type {
  NimiAppScope,
  NimiShellElement,
} from '@nimiplatform/app-shell';

export type InscapeShellState = {
  readonly scope: NimiAppScope | null;
  readonly viewKey: string | null;
  readonly accountId: string | null;
  readonly isWeb: boolean;
  readonly retainedDisconnect: boolean;
  readonly revoked: boolean;
  readonly error: string | null;
};

export type InscapeShellReadable = Pick<NimiShellElement, 'snapshot' | 'bootstrap'>;

export const INITIAL_INSCAPE_SHELL_STATE: InscapeShellState = {
  scope: null,
  viewKey: null,
  accountId: null,
  isWeb: false,
  retainedDisconnect: false,
  revoked: false,
  error: null,
};

const REVOKED_INSCAPE_SHELL_STATE: InscapeShellState = {
  ...INITIAL_INSCAPE_SHELL_STATE,
  revoked: true,
};

export function inscapeMountKey(accountId: string | null, viewKey: string): string {
  return accountId ? `${accountId}:${viewKey}` : viewKey;
}

export function readInscapeShellState(
  { snapshot, bootstrap }: InscapeShellReadable,
  previous: InscapeShellState,
): InscapeShellState {
  if (snapshot.revoked) return REVOKED_INSCAPE_SHELL_STATE;
  const { view, identity } = snapshot;
  if (!view || identity.status !== 'signed-in') return INITIAL_INSCAPE_SHELL_STATE;

  const accountId = identity.user?.accountId ?? null;
  if (view.scope) {
    return {
      scope: view.scope,
      viewKey: view.viewKey,
      accountId,
      isWeb: bootstrap.carrier === 'hosted-web',
      retainedDisconnect: false,
      revoked: false,
      error: null,
    };
  }

  // Keep the store mounted on the aborted scope until the same view reconnects.
  if (previous.scope?.signal.aborted && previous.viewKey === view.viewKey && previous.accountId === accountId) {
    return previous.retainedDisconnect ? previous : { ...previous, retainedDisconnect: true };
  }
  return INITIAL_INSCAPE_SHELL_STATE;
}
