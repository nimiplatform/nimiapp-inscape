import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_INSCAPE_SHELL_STATE,
  inscapeMountKey,
  readInscapeShellState,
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
  revoked = false,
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
    bootstrap: { carrier: 'hosted-web' },
    snapshot: {
      identity,
      runtime,
      busy: 'none',
      issue,
      pendingRevocation: false,
      revoked,
      view: webView,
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

  const retained = readInscapeShellState(disconnectedShell, connected);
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
  const reconnected = readInscapeShellState(reconnectedShell, afterStateSync);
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
  const afterSignOut = readInscapeShellState(signedOutShell, connected);
  assert.equal(afterSignOut.scope, null);
  assert.equal(afterSignOut.viewKey, null);
  assert.equal(afterSignOut.accountId, null);

  const manualShell = makeShell({
    accountId: 'acct-a',
    runtime: { status: 'disconnected', reason: 'manual-disconnect' },
  });
  const afterManual = readInscapeShellState(manualShell, connected);
  assert.equal(afterManual.scope, null);
  assert.equal(afterManual.viewKey, null);
  assert.equal(afterManual.revoked, false);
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
    webView: null,
    revoked: true,
  });

  const afterScopeChange = readInscapeShellState(pausedShell, connected);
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

  scopeA.controller.abort();
  // A transient disconnect reported under a different account must never retain acct-a's mounted scope.
  const transientOtherAccountShell = makeShell({
    accountId: 'acct-b',
    runtime: { status: 'recovering' },
    scope: null,
    webView: { viewKey: 'web-shared', scope: null },
  });
  const rejectedRetain = readInscapeShellState(transientOtherAccountShell, stateA);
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
  const stateB = readInscapeShellState(shellB, stateA);
  assert.equal(stateB.scope, scopeB.scope);
  assert.equal(stateB.accountId, 'acct-b');
  assert.notEqual(
    inscapeMountKey(stateA.accountId, stateA.viewKey),
    inscapeMountKey(stateB.accountId, stateB.viewKey),
  );
});
