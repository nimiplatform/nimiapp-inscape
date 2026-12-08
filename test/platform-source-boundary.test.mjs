import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const manifest = readFileSync(new URL('../nimi.app.yaml', import.meta.url), 'utf8');
const vite = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
const viteWeb = readFileSync(new URL('../vite.web.config.ts', import.meta.url), 'utf8');
const entry = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
const shellContext = readFileSync(new URL('../src/shell/nimi-shell-context.tsx', import.meta.url), 'utf8');
const appShell = readFileSync(new URL('../src/shell/App.tsx', import.meta.url), 'utf8');
const productArea = readFileSync(new URL('../src/shell/routes/product-area.tsx', import.meta.url), 'utf8');
const aiConfig = readFileSync(new URL('../src/shell/ai/inscape-ai-config.tsx', import.meta.url), 'utf8');
const aiClient = readFileSync(new URL('../src/shell/ai/inscape-runtime-ai-client.ts', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

const SEMVER_SPEC = /^\^?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

test('toolchain consumes public packages through dist exports for managed-web Desktop and Web', () => {
  assert.equal(packageJson.scripts.dev, 'nimi-app dev --shell electron');
  assert.equal(packageJson.scripts['dev:web'], 'nimi-app dev --platform web');
  assert.match(packageJson.scripts['build:web:release'], /vite build --config vite\.web\.config\.ts --mode web-release/);
  assert.match(packageJson.dependencies['@nimiplatform/sdk'], SEMVER_SPEC);
  assert.match(packageJson.dependencies['@nimiplatform/app-shell'], SEMVER_SPEC);
  assert.match(packageJson.dependencies['@nimiplatform/kit'], SEMVER_SPEC);
  assert.match(packageJson.devDependencies['@nimiplatform/app-tools'], SEMVER_SPEC);
  assert.equal(packageJson.dependencies['better-sqlite3'], undefined);
  assert.equal(packageJson.devDependencies.electron, undefined);
  assert.equal(existsSync(new URL('../src-electron', import.meta.url)), false);
  assert.equal(existsSync(new URL('../src/main.web.tsx', import.meta.url)), false);
  assert.equal(existsSync(new URL('../.nimi/config/build-profile.yaml', import.meta.url)), false);
  assert.equal(existsSync(new URL('../.nimi/config/app-identity.yaml', import.meta.url)), false);
  assert.equal(existsSync(new URL('../.nimi/admission/submission.yaml', import.meta.url)), false);
  assert.doesNotMatch(vite, /nimiSdkSourceRoot|nimiKitSourceRoot|alias:/);
  assert.match(vite, /nimiAppVitePlugin/);
  assert.match(vite, /outDir:\s*'dist\/renderer'/);
  assert.match(viteWeb, /nimiAppVitePlugin/);
});

test('manifest declares schema_version 2 carriers, local-only main AI slot, and Nimi-mediated storage', () => {
  assert.match(manifest, /^schema_version:\s*2$/mu);
  assert.match(manifest, /^profile:\s*standalone$/mu);
  assert.match(manifest, /^carriers:\n  - managed-web\n  - web$/mu);
  assert.match(manifest, /^surface_tone:\s*light$/mu);
  assert.match(manifest, /^public_slug:\s*inscape$/mu);
  assert.match(manifest, /^app_access:\n  - runtime\.consume$/mu);
  assert.match(manifest, /slot_id:\s*main/u);
  assert.match(manifest, /capability_contract:\s*text\.generate/u);
  assert.match(manifest, /local_only:\s*true/u);
  assert.match(manifest, /allowed_routes:\n      - local/u);
  assert.match(manifest, /renderer_origin: http:\/\/127\.0\.0\.1:1431/);
  assert.match(manifest, /command: pnpm run dev:web-renderer/);
  assert.match(manifest, /storage_policy:\n  kind: nimi-mediated-default/u);
  assert.match(manifest, /desktop:\n  window:\n    width: 1280/u);
  assert.doesNotMatch(manifest, /^(?:permissions|version|display_name|capability_contract_refs|required_standardized_feature_refs):/mu);
});

test('renderer uses host-injected app-shell elements, unified Runtime storage, and local-only scenario execute', () => {
  const combined = `${entry}\n${shellContext}\n${appShell}\n${productArea}\n${aiConfig}\n${aiClient}`;
  assert.match(shellContext, /from '@nimiplatform\/app-shell'/);
  assert.match(shellContext, /waitForNimiShell/);
  assert.match(shellContext, /getNimiShell/);
  assert.match(productArea, /<nimi-status-pill\b/);
  assert.match(productArea, /RuntimeStoragePersistenceAdapter/);
  assert.doesNotMatch(productArea, /SqlitePersistenceAdapter/);
  assert.match(aiConfig, /<nimi-model-pill\s+slot-id="main"/);
  assert.match(aiConfig, /openModelDrawer\('main'\)/);
  assert.match(aiConfig, /aiConfig\.(get|overwrite)/);
  assert.match(aiClient, /ai\.scenario\.execute/);
  assert.match(aiClient, /routePolicy:\s*'local-only'/);
  assert.doesNotMatch(combined, /@nimiplatform\/app-shell\/runtime/);
  assert.doesNotMatch(combined, /@nimiplatform\/kit\/auth\/app|@nimiplatform\/kit\/core\/app-session|@nimiplatform\/kit\/shell\/renderer\/bridge|@nimiplatform\/kit\/features\/model-config/);
  assert.doesNotMatch(combined, /ai\.text\.generateCandidate|runtime\.account|first-party|permissions/);
  assert.doesNotMatch(styles, /nimi-accent\.css/);
});
