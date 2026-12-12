import assert from 'node:assert/strict';
import test from 'node:test';
import { createInscapeRuntimeAiClient } from '../src/shell/ai/inscape-runtime-ai-client.ts';

function textGenerateResponse(text, finishReason = 'stop', traceId = 'trace-1') {
  return {
    output: {
      type: 'text-generate',
      items: [{ type: 'text', text }],
      finishReason,
    },
    traceId,
  };
}

test('AI client maps product text requests to one bounded local-only scenario execute call', async () => {
  let capturedSpec;
  let capturedOptions;
  let capturedConfigQuery;
  const client = createInscapeRuntimeAiClient({
    beforeGenerate: async () => true,
    getAgeContext: () => null,
    canProcess: () => true,
    getClient: () => ({
      aiConfig: {
        get: async (query) => {
          capturedConfigQuery = query;
          return {
            config: {
              capabilities: [
                { capabilityContract: 'text.generate', route: { oneofKind: 'local', local: {} } },
              ],
            },
          };
        },
      },
      ai: {
        scenario: {
          execute: async (spec, options) => {
            capturedSpec = spec;
            capturedOptions = options;
            return textGenerateResponse('  reflection  ');
          },
        },
      },
    }),
  });
  const result = await client.generate({
    mode: 'reflection-resonance',
    system: 'system',
    user: 'user',
  });
  assert.deepEqual(result, { ok: true, text: 'reflection' });
  assert.deepEqual(capturedConfigQuery, { slotId: 'main' });
  assert.equal(capturedSpec.type, 'text-generate');
  assert.deepEqual(capturedSpec.messages, [
    { role: 'system', text: 'system' },
    { role: 'user', text: 'user' },
  ]);
  assert.equal(capturedSpec.maxTokens <= 4096, true);
  assert.deepEqual(capturedOptions.selection, { slotId: 'main' });
  assert.equal(capturedOptions.routePolicy, 'local-only');
});

test('rechecks the main slot on retry and never executes a non-local choice', async () => {
  const reads = [];
  const submissions = [];
  let route = 'cloud';
  const app = createInscapeRuntimeAiClient({
    beforeGenerate: async () => true, getAgeContext: () => null, canProcess: () => true,
    getClient: () => ({
      aiConfig: { get: async ({ slotId }) => {
        reads.push(slotId);
        return { config: { capabilities: [{ capabilityContract: 'text.generate', route: { oneofKind: route } }] } };
      } },
      ai: { scenario: { execute: async (_, options) => {
        submissions.push([options.selection.slotId, options.routePolicy]);
        return textGenerateResponse('A local reflection');
      } } },
    }),
  });
  const draft = { mode: 'reflection-resonance', user: 'A draft to keep.' };
  assert.equal((await app.generate(draft)).failure.kind, 'scheduling_denied');
  assert.deepEqual(submissions, []);
  route = 'local';
  assert.equal((await app.generate(draft)).ok, true);
  assert.deepEqual(reads, ['main', 'main']);
  assert.deepEqual(submissions, [['main', 'local-only']]);
});

test('AI client fails closed when protected Runtime access rejects', async () => {
  const client = createInscapeRuntimeAiClient({
    beforeGenerate: async () => true,
    getAgeContext: () => null,
    canProcess: () => true,
    getClient: () => ({
      aiConfig: {
        get: async () => ({
          config: {
            capabilities: [
              { capabilityContract: 'text.generate', route: { oneofKind: 'local', local: {} } },
            ],
          },
        }),
      },
      ai: {
        scenario: {
          execute: async () => {
            throw new Error('local-app-access-denied');
          },
        },
      },
    }),
  });
  const result = await client.generate({ mode: 'reflection-resonance', user: 'user' });
  assert.equal(result.ok, false);
  assert.equal(result.failure.kind, 'runtime_unavailable');
});

test('unknown or missing structured modes are rejected before obtaining Runtime access', async () => {
  const client = createInscapeRuntimeAiClient({
    beforeGenerate: async () => true,
    getAgeContext: () => null,
    canProcess: () => true,
    getClient: () => {
      throw new Error('must not obtain Runtime access');
    },
  });
  for (const mode of ['open-chat', undefined, '']) {
    const result = await client.generate({ mode, user: 'hello' });
    assert.equal(result.ok, false);
    assert.equal(result.failure.kind, 'unsupported_mode');
  }
});

test('quarantine during AI configuration prevents model dispatch', async () => {
  let allowed = true;
  let calls = 0;
  const client = createInscapeRuntimeAiClient({
    beforeGenerate: async () => true,
    getAgeContext: () => null,
    canProcess: () => allowed,
    getClient: () => ({
      aiConfig: {
        get: async () => {
          allowed = false;
          return {
            config: {
              capabilities: [{ capabilityContract: 'text.generate', route: { oneofKind: 'local', local: {} } }],
            },
          };
        },
      },
      ai: {
        scenario: {
          execute: async () => {
            calls++;
            return textGenerateResponse('must not dispatch');
          },
        },
      },
    }),
  });
  const result = await client.generate({ mode: 'reflection-resonance', user: 'Synthetic source.' });
  assert.equal(result.ok, false);
  assert.equal(result.failure.kind, 'processing_stopped');
  assert.equal(calls, 0);
});

test('a model response arriving after quarantine is discarded', async () => {
  let allowed = true;
  let resolve;
  const client = createInscapeRuntimeAiClient({
    beforeGenerate: async () => true,
    getAgeContext: () => null,
    canProcess: () => allowed,
    getClient: () => ({
      aiConfig: {
        get: async () => ({
          config: {
            capabilities: [{ capabilityContract: 'text.generate', route: { oneofKind: 'local', local: {} } }],
          },
        }),
      },
      ai: {
        scenario: {
          execute: () => new Promise((done) => {
            resolve = done;
          }),
        },
      },
    }),
  });
  const pending = client.generate({ mode: 'reflection-resonance', user: 'Synthetic source.' });
  await new Promise((done) => setImmediate(done));
  allowed = false;
  resolve(textGenerateResponse('A late synthetic response.'));
  const result = await pending;
  assert.equal(result.ok, false);
  assert.equal(result.failure.kind, 'processing_stopped');
});

test('a cancelled source review prevents obtaining Runtime access or model dispatch', async () => {
  const client = createInscapeRuntimeAiClient({
    canProcess: () => true,
    beforeGenerate: async () => false,
    getAgeContext: () => null,
    getClient: () => {
      throw new Error('must not obtain Runtime access before source approval');
    },
  });
  const result = await client.generate({ mode: 'reflection-resonance', user: 'Synthetic source.' });
  assert.equal(result.ok, false);
  assert.equal(result.failure.kind, 'processing_stopped');
});

for (const [finishReason, kind] of [['length', 'incomplete_output'], ['content-filter', 'content_filtered']]) {
  test(`a nonempty ${finishReason} response is never adopted as a complete candidate`, async () => {
    const client = createInscapeRuntimeAiClient({
      canProcess: () => true,
      beforeGenerate: async () => true,
      getAgeContext: () => null,
      getClient: () => ({
        aiConfig: {
          get: async () => ({
            config: {
              capabilities: [{ capabilityContract: 'text.generate', route: { oneofKind: 'local', local: {} } }],
            },
          }),
        },
        ai: {
          scenario: {
            execute: async () => textGenerateResponse('Nonempty unfinished output', finishReason, 'trace-incomplete'),
          },
        },
      }),
    });
    const result = await client.generate({ mode: 'today-read', user: 'Reviewed source.' });
    assert.equal(result.ok, false);
    assert.equal(result.failure.kind, kind);
  });
}
