# Inscape (心相) AGENTS.md

> Authoritative module-level instructions for AI agents working on Inscape.

## Identity

- **App name (Chinese)**: 心相
- **App name (English)**: Inscape
- **Canonical Nimi app_id**: `nimi.inscape`
- **Product slug**: `inscape`
- **Electron App Access id**: `nimi.inscape`
- **Submitted manifest app_id**: `nimi.inscape`
- **One-line**: A fully local, open-source, 18+ desktop app that turns Jungian
  typology (cognitive-function stack + Beebe archetypes) into daily-life
  application — type as a moving probability distribution, refined only by
  user-driven signals.
- **Status**: Pre-Alpha; not yet launched. Implementation and actual acceptance are tracked separately.

## Provenance

Forked 2026-06-05 from `nimiapp-shijing`'s **non-product** consumption layer
(`src/shell/**`, the former Tauri shell wiring, the persistence
interface, the test/build/governance scaffold). ShiJing's product layer
(astrology pipeline, ShiJingSpace domain, product tabs) was **not** carried
over. There must be **no** shijing / astrology / `SJG-*` remnants in this repo.

Current executable product rules live under `.nimi/spec/**`. The original
product targets remain in the nimi-realm topic
`.nimi/topics/ongoing/2026-05-27-inscape-app-design-and-audit-closure`
(`product-manual.md` and `user-storyboard.md`). Unwired targets are not retired
by their absence from the current implementation. Material product choices
require the user's decision before canonical rules are updated.

`docs/authority-implementation-status.yaml`, journey reports, and `.nimi/local/**`
are implementation or historical verification evidence, never product authority.
Their age or a passing command does not establish current product completion.

## Architecture

| Layer | Technology | Location |
|-------|-----------|----------|
| Desktop carrier | Shared Nimi Managed Web Desktop Carrier (`managed-web-pnpm-vite`, `desktop-universal`) | managed by Nimi Home (`NimiAppHost`) |
| Frontend | React 19 + Vite 8 | `src/product`, `src/shell` (`src/main.tsx`, `src/main.web.tsx`) |
| Consumption layer | protected App Access bootstrap (`createDesktopNimiAppSession` / `createWebNimiAppSession`) | `src/shell/{infra,persistence,routes}` |
| Persistence | **Nimi-mediated private app storage** (`nimi-mediated-default`) | `src/shell/persistence/runtime-storage-persistence-adapter.ts` |
| AI wording | `runtime.consume` via `ai.text.generateCandidate` (local-only) | `src/shell/ai/**` |
| UI components | `@nimiplatform/kit` | public package exports |
| Domain (product) | InscapeSpace + IS-* contracts | `src/domain`, `src/contracts` |

`@nimiplatform/{sdk,kit,app-tools}` consume complete npm packages through built
exports, with declared combinations validated by the selected app-tools package.
Current development resolves the published combination from the registry.
Complete local archive overrides remain available for explicit platform iteration.

## Hard boundaries

- **18+ fail-close (G1 / T1-04 / T1-05)**: `RuntimeStoragePersistenceAdapter`
  persists `product/inscape-space.json` (and recovery-only
  `product/inscape-quarantine-pending.json`) in Nimi-mediated private app
  storage and refuses any write unless `attested_adult === true` on the space
  and every active subject. Keep this gate at the persistence boundary.
- **Runtime owns identity**: the app never custodies access/refresh tokens
  (protected local App Access `auth.status` + `currentUser.get`). No app-owned
  token surface.
- **Local only**: no cloud, no telemetry, no cross-app data hub.
- **No astrology**: this is typology, not bazi/ganzhi. No ShiJing vocabulary.
- **No legacy/compat shims, no fallback that hides a contract violation.**

## Verification

```bash
pnpm build     # typecheck + Vite renderer (dist/renderer)
pnpm test      # node --test test/*.test.mjs
pnpm lint
```

## Conventions

- ULID for new IDs. ISO 8601 (UTC, explicit `Z`) for persisted timestamps.
- ESM imports use the `.ts` extension for in-repo TypeScript (Node 24 native
  type-strip; `tsconfig` `allowImportingTsExtensions`).
- `Logger`/structured logging via `src/shell/infra/renderer-log.ts`; never bare
  `console.*` in product source.
- `.nimi/methodology/authority-authoring.yaml` is managed by
  `@nimiplatform/nimi-coding`; app-specific configuration remains host owned.

<!-- nimicoding:managed:agents:start -->
# Nimi Coding Managed Block

- Canonical product authority lives under `.nimi/spec/**` (`*.authority.yaml` or `*.authority.md` only). Keep derived and local verification output under `.nimi/local/**`; it is never product authority.
- Invoke the pinned project-local CLI as `pnpm exec nimicoding` from the repository root (never a global `nimicoding` binary in `PATH`). Routine implementation against settled contracts needs no authority call; query on demand when editing `.nimi/spec/**` or resolving an authority, ownership, static-dependency, or explicit-link question.
- Before editing authority, running authority or code queries, or adding `@nimi-authority` markers, read `.nimi/methodology/authority-authoring.yaml` on demand for full commands, budgets, boundaries, and examples.
- After editing `.nimi/spec/**`, run `pnpm exec nimicoding authority fmt` on each changed file, then `pnpm exec nimicoding authority check .nimi/spec` on the complete canonical root. Refused, missing, or incomplete results supply no usable context; pause only decisions that depend on them.
<!-- nimicoding:managed:agents:end -->

<!-- nimi-app:managed:start -->
## Nimi App development

- For auditing adaptation feasibility or cost, creating, adapting, upgrading or releasing this App, read [the lifecycle skill](.agents/skills/nimi-app-lifecycle/SKILL.md) and only the relevant scenario. Audit-only requests do not begin implementation; prior reports remain evidence-dependent.
- `nimi.app.yaml` (`schema_version: 2`) is the sole declarative intent file (`carriers`, `locales.en`, `ai_slots`, `remote_access`, `surface_tone`, `storage_policy`, `build`), and `package.json` is the sole version source. Use `@nimiplatform/app-shell` (`<nimi-shell>`, `<nimi-status-pill>`, `<nimi-model-pill slot-id="...">`, `waitForNimiShell()`) and `nimiAppVitePlugin()` from `@nimiplatform/app-tools/vite`. Never import `@nimiplatform/app-shell/runtime` in `web`/`managed-web` carriers or use `<nimi-model-pill slot=...>`.
- Keep App-owned product behavior, Host code, business accounts and non-AI services with this repository. Declare registry versions for `@nimiplatform/sdk` and `@nimiplatform/app-shell`, plus `@nimiplatform/kit` for `native` Electron hosts or optional Kit UI and loopback OpenAI support. Keep the App's ranges when updating App Tools.
- Development and local `pack --target <t> --production` may consume complete local `.tgz` overrides; public `check --production`, `build --production`, `check/pack --storefront --production`, and `web-release` require published registry resolutions. `check` unconditionally verifies installed `node_modules` freshness for all `@nimiplatform/*` dependencies.
- App Tools owns its lifecycle skill, this block, managed release workflows and scaffold lock (for fresh scaffolds); preserve other instructions, product source and licenses. Existing adoption does not create a scaffold lock or redundant `.nimi/*.yaml` files.
- Maintain root `NIMI_APP.md` as the canonical English (`en`) user introduction (purpose, first steps, configuration, data handling, limitations and help) and `NIMI_APP.<lang>.md` for non-`en` locales; `NIMI_APP.en.md`, `metadata.readme` and README fallback are strictly forbidden. Sync never overwrites or recreates user introductions.
- Product-operation guides apply to their specific business tasks; they do not replace the Nimi development boundary.
- Reuse the user's confirmed scope and authorization. Report command checks separately from actual App journeys; unrun relevant paths remain NOT-VERIFIED.
<!-- nimi-app:managed:end -->
