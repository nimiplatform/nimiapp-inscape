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

- For Nimi feasibility, integration, upgrades, Home introductions, verification or release, use the [App lifecycle guide](.agents/skills/nimi-app-lifecycle/SKILL.md) and the relevant scenario. Follow this App's own guides for business tasks.
- Keep the user's scope and decisions. Audits and plans deliver evidence and recommendations. Implement only when authorized. Recheck earlier assumptions if inputs change.
- `nimi.app.yaml` v2 declares intent. `package.json` supplies the version. Preserve the App's Host, product logic, accounts, registry ranges and licenses. Use the public SDK and App Shell for Nimi access.
- **Keep integration non-intrusive and ownership clear**: Nimi Center (`<nimi-shell>`) owns sign-in, PC connection status, transient reconnect notices and model selection. Mount `<nimi-shell>` as an empty sibling (never wrap the App root) and gate Nimi actions on demand with `requireNimiRuntime()`. Do not add persistent Nimi status bars, connection badges or optional-slot nags to App headers, sidebars or onboarding. Unauthenticated usage, draft lifecycle and local/managed storage strategy belong strictly to the App, not Nimi.
- Keep the English Home introduction in `NIMI_APP.md` and translations in `NIMI_APP.<lang>.md` for other languages. Keep App-specific instructions outside this managed block and the lifecycle skill directory.
- Verify the actual user outcome. Report command checks separately and mark relevant unrun paths `NOT-VERIFIED` with their impact.
<!-- nimi-app:managed:end -->
