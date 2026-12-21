import type {
  NimiAppScope,
  NimiAppSessionSnapshot,
  NimiShellElement,
  NimiShellEvents,
} from '@nimiplatform/app-shell';

const REVOCATION_REASON_CODES = new Set([
  'RUNTIME_CLIENT_SOURCE_PAUSED',
  'RUNTIME_CLIENT_NOT_ADMITTED',
  'SOURCE_NOT_ALLOWED',
  'RUNTIME_CLIENT_CONTEXT_INVALID',
  'PRIMARY_RUNTIME_BINDING_CHANGED',
  'RUNTIME_CLIENT_SOURCE_CHANGED',
]);

export type InscapeShellState = {
  readonly scope: NimiAppScope | null;
  readonly viewKey: string | null;
  readonly accountId: string | null;
  readonly isWeb: boolean;
  readonly retainedDisconnect: boolean;
  readonly revoked: boolean;
  readonly error: string | null;
};

export type InscapeShellReadable = Pick<NimiShellElement, 'snapshot' | 'scope'>;
export type InscapeScopeChangeDetail = NimiShellEvents['nimi:scope-change']['detail'];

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

function isRevocationSnapshot(snapshot: NimiAppSessionSnapshot): boolean {
  return (
    snapshot.pendingRevocation ||
    REVOCATION_REASON_CODES.has(snapshot.issue?.reasonCode ?? '')
  );
}

export function reduceInscapeRevoked(): InscapeShellState {
  return REVOKED_INSCAPE_SHELL_STATE;
}

export function readInscapeShellState(
  shell: InscapeShellReadable,
  previous: InscapeShellState,
): InscapeShellState {
  const snapshot = shell.snapshot;
  if (isRevocationSnapshot(snapshot)) return REVOKED_INSCAPE_SHELL_STATE;
  if (snapshot.identity.status !== 'signed-in') return INITIAL_INSCAPE_SHELL_STATE;

  const accountId = snapshot.identity.user?.accountId ?? null;
  const web = snapshot.webView;
  const scope = shell.scope;
  const viewKey = web?.viewKey ?? scope?.viewKey ?? null;
  if (!viewKey) {
    return previous.revoked ? REVOKED_INSCAPE_SHELL_STATE : INITIAL_INSCAPE_SHELL_STATE;
  }

  if (scope) {
    if (previous.revoked && snapshot.runtime.status !== 'connected') {
      return REVOKED_INSCAPE_SHELL_STATE;
    }
    return {
      scope,
      viewKey,
      accountId,
      isWeb: web !== null,
      retainedDisconnect: false,
      revoked: false,
      error: null,
    };
  }

  if (previous.revoked) return REVOKED_INSCAPE_SHELL_STATE;
  if (snapshot.runtime.status === 'disconnected' && snapshot.runtime.reason) {
    return INITIAL_INSCAPE_SHELL_STATE;
  }

  // During a retained transient disconnect for the same admitted account and view,
  // keep the mounted store and unsent drafts alive while the aborted signal
  // prevents storage writes and stale AI dispatch.
  if (
    previous.scope !== null &&
    web !== null &&
    previous.viewKey === web.viewKey &&
    previous.accountId === accountId
  ) {
    return previous.retainedDisconnect ? previous : { ...previous, retainedDisconnect: true };
  }

  return INITIAL_INSCAPE_SHELL_STATE;
}

export function reduceInscapeScopeChange(
  detail: InscapeScopeChangeDetail,
  shell: InscapeShellReadable,
  previous: InscapeShellState,
): InscapeShellState {
  if (detail.reason === 'revoked') return REVOKED_INSCAPE_SHELL_STATE;
  if (detail.reason === 'signed-out' || detail.reason === 'manual-disconnect') {
    return INITIAL_INSCAPE_SHELL_STATE;
  }

  const snapshot = shell.snapshot;
  if (isRevocationSnapshot(snapshot)) return REVOKED_INSCAPE_SHELL_STATE;
  if (snapshot.identity.status !== 'signed-in') return INITIAL_INSCAPE_SHELL_STATE;

  const accountId = snapshot.identity.user?.accountId ?? null;
  if (detail.reason === 'transient-disconnect') {
    if (
      detail.retained &&
      !previous.revoked &&
      previous.scope !== null &&
      detail.viewKey !== null &&
      previous.viewKey === detail.viewKey &&
      previous.accountId === accountId
    ) {
      return previous.retainedDisconnect ? previous : { ...previous, retainedDisconnect: true };
    }
    return INITIAL_INSCAPE_SHELL_STATE;
  }

  if (detail.reason === 'session-changed' && (!detail.retained || !detail.scope)) {
    return INITIAL_INSCAPE_SHELL_STATE;
  }

  const liveScope = detail.scope ?? shell.scope;
  if (!liveScope) return INITIAL_INSCAPE_SHELL_STATE;
  const viewKey = detail.viewKey ?? snapshot.webView?.viewKey ?? liveScope.viewKey;
  return {
    scope: liveScope,
    viewKey,
    accountId,
    isWeb: snapshot.webView !== null,
    retainedDisconnect: false,
    revoked: false,
    error: null,
  };
}
