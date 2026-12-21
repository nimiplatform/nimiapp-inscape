import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_INSCAPE_SHELL_STATE,
  inscapeMountKey,
  readInscapeShellState,
  reduceInscapeRevoked,
  reduceInscapeScopeChange,
} from '../src/shell/nimi-shell-state.ts';

function fakeScope(viewKey, aborted = false) {
  const controller = new AbortController();
  if (aborted) controller.abort(new DOMException('Runtime disconnected', 'AbortError'));
  return {
    controller,
    scope: {
      client: {},
      features: { modelSettings: true, localAgents: false, agentManagement: false },
      signal: controller.signal,
      viewKey,
    },
  };
}

function makeShell({
  accountId = 'acct-a',
  identityStatus = 'signed-in',
  runtime = { status: 'disconnected' },
  scope = null,
  webView = null,
  pendingRevocation = false,
  issue = null,
} = {}) {
  const identity = identityStatus === 'signed-in'
    ? {
        status: 'signed-in',
        user: { displayName: 'Tester', accountId },
        viewKey: `identity-${accountId}`,
        signal: new AbortController().signal,
      }
    : { status: identityStatus };
  return {
    scope,
    snapshot: {
      identity,
      runtime,
      busy: 'none',
      issue,
      pendingRevocation,
      webView,
    },
  };
}

test('web transient disconnect retains mounted view and reconnect swaps live scope without resetting mount key', () => {
  const first = fakeScope('connection-1');
  const connectedShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'connected', scope: first.scope },
    scope: first.scope,
    webView: { viewKey: 'web-1-1', scope: first.scope },
  });

  const connected = readInscapeShellState(connectedShell, INITIAL_INSCAPE_SHELL_STATE);
  assert.equal(connected.scope, first.scope);
  assert.equal(connected.viewKey, 'web-1-1');
  assert.equal(connected.accountId, 'acct-a');
  assert.equal(connected.isWeb, true);
  assert.equal(connected.retainedDisconnect, false);
  const initialKey = inscapeMountKey(connected.accountId, connected.viewKey);

  // Transient disconnect aborts scope1 but retains the web view so unsent reflection text stays mounted.
  first.controller.abort(new DOMException('Offline', 'AbortError'));
  const disconnectedShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'recovering' },
    scope: null,
    webView: { viewKey: 'web-1-1', scope: null },
  });

  const retained = reduceInscapeScopeChange(
    { scope: null, viewKey: 'web-1-1', retained: true, reason: 'transient-disconnect' },
    disconnectedShell,
    connected,
  );
  assert.equal(retained.scope, first.scope);
  assert.equal(retained.viewKey, 'web-1-1');
  assert.equal(retained.retainedDisconnect, true);
  assert.equal(inscapeMountKey(retained.accountId, retained.viewKey), initialKey);

  // Trailing nimi:state-change during recovery preserves the exact retained state.
  const afterStateSync = readInscapeShellState(disconnectedShell, retained);
  assert.equal(afterStateSync, retained);

  // Reconnect provides a fresh live scope2 with the same viewKey and mount key.
  const second = fakeScope('connection-2');
  const reconnectedShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'connected', scope: second.scope },
    scope: second.scope,
    webView: { viewKey: 'web-1-1', scope: second.scope },
  });
  const reconnected = reduceInscapeScopeChange(
    { scope: second.scope, viewKey: 'web-1-1', retained: true, reason: 'connected' },
    reconnectedShell,
    afterStateSync,
  );
  assert.equal(reconnected.scope, second.scope);
  assert.equal(reconnected.viewKey, 'web-1-1');
  assert.equal(reconnected.retainedDisconnect, false);
  assert.equal(inscapeMountKey(reconnected.accountId, reconnected.viewKey), initialKey);
});

test('explicit sign-out and manual disconnect tear down the mounted workspace immediately', () => {
  const first = fakeScope('connection-1');
  const connectedShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'connected', scope: first.scope },
    scope: first.scope,
    webView: { viewKey: 'web-1-1', scope: first.scope },
  });
  const connected = readInscapeShellState(connectedShell, INITIAL_INSCAPE_SHELL_STATE);

  const signedOutShell = makeShell({
    identityStatus: 'signed-out',
    runtime: { status: 'disconnected', reason: 'signed-out' },
    scope: null,
    webView: null,
  });
  const afterSignOut = reduceInscapeScopeChange(
    { scope: null, viewKey: null, retained: false, reason: 'signed-out' },
    signedOutShell,
    connected,
  );
  assert.equal(afterSignOut.scope, null);
  assert.equal(afterSignOut.viewKey, null);
  assert.equal(afterSignOut.accountId, null);

  // Even if webView were stale, manual-disconnect with retained: false must never retain private state.
  const manualShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'disconnected', reason: 'manual-disconnect' },
    scope: null,
    webView: { viewKey: 'web-1-1', scope: null },
  });
  const afterManual = reduceInscapeScopeChange(
    { scope: null, viewKey: 'web-1-1', retained: false, reason: 'manual-disconnect' },
    manualShell,
    connected,
  );
  assert.equal(afterManual.scope, null);
  assert.equal(afterManual.viewKey, null);
  assert.equal(readInscapeShellState(manualShell, connected).scope, null);
});

test('revocation clears private state even without pendingRevocation and resists trailing state-change', () => {
  const first = fakeScope('connection-1');
  const connectedShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'connected', scope: first.scope },
    scope: first.scope,
    webView: { viewKey: 'web-1-1', scope: first.scope },
  });
  const connected = readInscapeShellState(connectedShell, INITIAL_INSCAPE_SHELL_STATE);

  const pausedShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'disconnected' },
    scope: null,
    webView: { viewKey: 'web-1-1', scope: null },
    pendingRevocation: false,
    issue: {
      area: 'runtime',
      message: 'Source paused by PC Home.',
      reasonCode: 'RUNTIME_CLIENT_SOURCE_PAUSED',
    },
  });

  const afterRevokedEvent = reduceInscapeRevoked();
  assert.equal(afterRevokedEvent.scope, null);
  assert.equal(afterRevokedEvent.viewKey, null);
  assert.equal(afterRevokedEvent.revoked, true);

  const afterScopeChange = reduceInscapeScopeChange(
    { scope: null, viewKey: 'web-1-1', retained: false, reason: 'revoked' },
    pausedShell,
    connected,
  );
  assert.equal(afterScopeChange.scope, null);
  assert.equal(afterScopeChange.viewKey, null);
  assert.equal(afterScopeChange.revoked, true);

  // Trailing nimi:state-change while still paused must keep workspace unmounted.
  const afterTrailingState = readInscapeShellState(pausedShell, afterScopeChange);
  assert.equal(afterTrailingState.scope, null);
  assert.equal(afterTrailingState.viewKey, null);
  assert.equal(afterTrailingState.revoked, true);
});

test('account switch always isolates prior user state and produces a distinct mount key', () => {
  const scopeA = fakeScope('connection-1');
  const shellA = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'connected', scope: scopeA.scope },
    scope: scopeA.scope,
    webView: { viewKey: 'web-shared', scope: scopeA.scope },
  });
  const stateA = readInscapeShellState(shellA, INITIAL_INSCAPE_SHELL_STATE);

  // A transient disconnect reported under a different account must never retain acct-a's mounted scope.
  const transientOtherAccountShell = makeShell({
    accountId: 'acct-b',
    runtime: { status: 'recovering' },
    scope: null,
    webView: { viewKey: 'web-shared', scope: null },
  });
  const rejectedRetain = reduceInscapeScopeChange(
    { scope: null, viewKey: 'web-shared', retained: true, reason: 'transient-disconnect' },
    transientOtherAccountShell,
    stateA,
  );
  assert.equal(rejectedRetain.scope, null);
  assert.equal(rejectedRetain.viewKey, null);

  // Connecting acct-b yields a distinct mount key even if viewKey collided.
  const scopeB = fakeScope('connection-2');
  const shellB = makeShell({
    accountId: 'acct-b',
    runtime: { status: 'connected', scope: scopeB.scope },
    scope: scopeB.scope,
    webView: { viewKey: 'web-shared', scope: scopeB.scope },
  });
  const stateB = reduceInscapeScopeChange(
    { scope: scopeB.scope, viewKey: 'web-shared', retained: false, reason: 'connected' },
    shellB,
    stateA,
  );
  assert.equal(stateB.scope, scopeB.scope);
  assert.equal(stateB.accountId, 'acct-b');
  assert.notEqual(
    inscapeMountKey(stateA.accountId, stateA.viewKey),
    inscapeMountKey(stateB.accountId, stateB.viewKey),
  );
});
