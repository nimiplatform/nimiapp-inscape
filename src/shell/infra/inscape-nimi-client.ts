import { getNimiShell, type NimiAppScope } from '@nimiplatform/app-shell';

export function getInscapeNimiClient(): NimiAppScope['client'] {
  const scope = getNimiShell()?.scope;
  if (!scope) throw new Error('Inscape Runtime access is unavailable.');
  scope.signal.throwIfAborted();
  return scope.client;
}
