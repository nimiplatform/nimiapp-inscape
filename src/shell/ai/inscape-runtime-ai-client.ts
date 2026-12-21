import { isStructuredAiMode, type StructuredAiMode } from '../../domain/ai-mode.ts';
import type { NimiAppRuntimeClient } from '@nimiplatform/sdk';
import { getInscapeNimiClient } from '../infra/inscape-nimi-client.ts';

export const INSCAPE_MAIN_SLOT_ID = 'main';

export type InscapeAiRuntimeClient = Pick<NimiAppRuntimeClient, 'aiConfig' | 'ai'>;

export type InscapeTextRequest = {
  readonly mode: StructuredAiMode;
  readonly system?: string;
  readonly user: string;
  readonly temperature?: number;
};
export type InscapeTextFailureKind =
  | 'runtime_unavailable'
  | 'connection_required'
  | 'scheduling_denied'
  | 'empty_output'
  | 'incomplete_output'
  | 'content_filtered'
  | 'processing_stopped'
  | 'unsupported_mode';
export type InscapeTextResult =
  | { ok: true; text: string }
  | { ok: false; failure: { kind: InscapeTextFailureKind; detail: string } };

export type InscapeRuntimeEnsureResult =
  | {
      readonly ok: true;
      readonly scope: {
        readonly client: InscapeAiRuntimeClient;
        readonly signal: AbortSignal;
      };
    }
  | {
      readonly ok: false;
      readonly reason: string;
      readonly prompted: boolean;
    };

export type InscapeRuntimeAiClientOptions = {
  readonly getClient?: () => InscapeAiRuntimeClient;
  readonly ensureRuntime?: () => Promise<InscapeRuntimeEnsureResult>;
  readonly signal?: AbortSignal;
  readonly canProcess: () => boolean;
  readonly beforeGenerate: () => Promise<boolean>;
  readonly getAgeContext: (request: InscapeTextRequest) => string | null;
};

export interface InscapeRuntimeAiClient {
  generate(request: InscapeTextRequest): Promise<InscapeTextResult>;
}

export function shouldShowInscapeAiError(kind: InscapeTextFailureKind): boolean {
  return kind !== 'processing_stopped' && kind !== 'connection_required';
}

export function createInscapeRuntimeAiClient(
  options: InscapeRuntimeAiClientOptions,
): InscapeRuntimeAiClient {
  const getClient = options.getClient ?? getInscapeNimiClient;
  const stopped = (): InscapeTextResult => ({
    ok: false,
    failure: { kind: 'processing_stopped', detail: 'Source material is no longer available for analysis.' },
  });
  return {
    async generate(request) {
      // @nimi-authority: rule.inscape.runtime-ai.r003
      if (!isStructuredAiMode(request.mode))
        return {
          ok: false,
          failure: { kind: 'unsupported_mode', detail: 'Unsupported structured exploration mode.' },
        };
      let activeSignal = options.signal;
      const isActive = (signal: AbortSignal | undefined = activeSignal) =>
        !signal?.aborted && options.canProcess();
      try {
        // @nimi-authority: rule.inscape.privacy.r003
        if (options.ensureRuntime) {
          if (!options.canProcess()) return stopped();
          if (!(await options.beforeGenerate()) || !options.canProcess()) return stopped();
        } else {
          if (!isActive()) return stopped();
          if (!(await options.beforeGenerate()) || !isActive()) return stopped();
        }
        // @nimi-authority: rule.inscape.runtime-ai.r002
        let client: InscapeAiRuntimeClient;
        if (options.ensureRuntime) {
          const ensured = await options.ensureRuntime();
          if (!options.canProcess()) return stopped();
          if (!ensured.ok) {
            if (ensured.prompted) {
              return {
                ok: false,
                failure: {
                  kind: 'connection_required',
                  detail: 'Nimi Runtime connection or local model selection is required.',
                },
              };
            }
            if (ensured.reason === 'slot-unconfigured' || ensured.reason === 'slot-blocked') {
              return {
                ok: false,
                failure: {
                  kind: 'scheduling_denied',
                  detail: 'Inscape requires a local text model route.',
                },
              };
            }
            return {
              ok: false,
              failure: {
                kind: 'runtime_unavailable',
                detail: `Inscape Runtime access is unavailable (${ensured.reason}).`,
              },
            };
          }
          client = ensured.scope.client;
          activeSignal = ensured.scope.signal;
          if (!isActive(activeSignal)) return stopped();
        } else {
          client = getClient();
        }
        const config = await client.aiConfig.get({ slotId: INSCAPE_MAIN_SLOT_ID });
        if (!isActive(activeSignal)) return stopped();
        const binding = config.config?.capabilities.find(
          (item) => item.capabilityContract === 'text.generate',
        );
        if (binding?.route.oneofKind !== 'local') {
          return {
            ok: false,
            failure: {
              kind: 'scheduling_denied',
              detail: 'Inscape requires a local text model route.',
            },
          };
        }
        const context = options.getAgeContext(request);
        const system = [request.system, context].filter(Boolean).join('\n\n');
        const result = await client.ai.scenario.execute(
          {
            type: 'text-generate',
            messages: [
              ...(system ? [{ role: 'system' as const, text: system }] : []),
              { role: 'user' as const, text: request.user },
            ],
            temperature: request.temperature ?? 0.7,
            topP: 0.95,
            maxTokens: 3072,
          },
          {
            selection: { slotId: INSCAPE_MAIN_SLOT_ID },
            routePolicy: 'local-only',
            ...(activeSignal ? { signal: activeSignal } : {}),
          },
        );
        if (!isActive(activeSignal)) return stopped();
        if (result.output.type !== 'text-generate') {
          return {
            ok: false,
            failure: {
              kind: 'runtime_unavailable',
              detail: 'Runtime returned an unexpected scenario output type.',
            },
          };
        }
        if (result.output.finishReason !== 'stop') {
          return {
            ok: false,
            failure: result.output.finishReason === 'content-filter'
              ? { kind: 'content_filtered', detail: 'Runtime filtered this response. No candidate was adopted.' }
              : { kind: 'incomplete_output', detail: 'Runtime stopped before completing this response. No candidate was adopted.' },
          };
        }
        const output = result.output.items
          .filter((item): item is Extract<typeof item, { readonly type: 'text' }> => item.type === 'text')
          .map((item) => item.text)
          .join('')
          .trim();
        if (!output) {
          return {
            ok: false,
            failure: { kind: 'empty_output', detail: 'Runtime returned empty text.' },
          };
        }
        return { ok: true, text: output };
      } catch (error) {
        if (activeSignal?.aborted) return stopped();
        return {
          ok: false,
          failure: {
            kind: 'runtime_unavailable',
            detail: error instanceof Error ? error.message : String(error),
          },
        };
      }
    },
  };
}
