Current development dependencies are SDK 0.25.0-rc.1, Kit/native 0.25.0-rc.2, App Tools 0.16.0-rc.43 and Nimi Coding 0.7.1. The checked-in pnpm lock resolves these packages from the public registry. Run `pnpm install --frozen-lockfile`, `pnpm exec nimi-app check`, then `pnpm dev` with a matching source-built Nimi Runtime and Home. App versions and published App releases are unchanged. Earlier versioned notes retain their original acceptance scope. Home uses the App-owned root `NIMI_APP.md`; this README remains developer documentation.

Upgrade verification: public-registry installation, frozen-lockfile installation, App Tools checks and the applicable type/Host build checks passed. Desktop-supervised macOS development opened the existing local space, notes and settings. New model-output journeys and packaged installation were not rerun; earlier evidence below retains its stated versions and scope.

[App introduction and usage](NIMI_APP.md)

# Inscape (心相)

> A private, local-first space for Jungian personality exploration, daily reflection, and mindful relationships.

Inscape is designed for thoughtful adults (18+) who want to understand their inner patterns, navigate difficult choices, and improve their relationships through the lens of cognitive functions. It offers a space for personal reflection rather than clinical assessment. Your journals, relationship notes, and reflections live in your primary PC Nimi Runtime's private app storage, and AI reflections run locally on your device.

---

## The Experience

Inscape is not an automated personality quiz that slaps a four-letter label on you. It is a quiet workbench for self-discovery where a personality type is an optional starting point, never a constraint.

- **Today's Field Notes & Inner Weather**: Log a real lived moment, an emotional shift, or a dilemma. Save it as a pure personal note, or invite local AI to explore the underlying cognitive dynamics.
- **The Inner Roundtable**: Bring a challenging decision before eight distinct cognitive-function perspectives. Hear different internal voices, explore alternative interpretations, and take one actionable experiment back into daily life.
- **Between Us**: Reflect on interactions with other adults (18+), compare tentative perspectives, unpack misunderstandings, and draft clearer, non-confrontational ways to express your needs.
- **About Me**: Visualize your dynamic cognitive function map with explicit confidence levels. Inspect field notes, review past experiments, and observe how your preferences evolve over time.

### How AI Works in Inscape

- **Local Inference Only**: AI requests use a configured Local text route through Nimi Runtime and never fall back to a cloud connector. If your local model is offline or busy, your notes remain safely saved on disk.
- **You Remain in Control**: AI reflections propose gentle profile calibrations only when you explicitly request them. You review every suggested adjustment before accepting it, and any accepted change can be revoked at any time.
- **Full Data Sovereignty**: Notes, relationship entries, and AI readings can be individually inspected, edited, or permanently deleted.

---

## Getting Started & Development

### Prerequisites
- [Nimi Desktop](https://nimi.ai/download) or local source dev environment.
- A ready local text model selected in Nimi Home.

### Running Locally
```bash
# Install dependencies
pnpm install

# Start in Desktop-supervised development mode
pnpm dev
```

To list existing local registrations or resume an existing workspace session:
```bash
# List registrations
pnpm dev -- --list-registrations

# Resume a specific registration
pnpm dev -- --resume <selector>
```

### Production Build & Packaging
```bash
# Synchronize and check project constraints
pnpm run sync
pnpm exec nimi-app check --production

# Run tests
pnpm exec nimi-app test

# Build and package for the shared managed-web desktop carrier
pnpm exec nimi-app build --target desktop-universal --production
pnpm exec nimi-app pack --target desktop-universal --production
```

---

## Data Privacy & Storage

- **Nimi-Mediated Private App Storage**: Desktop and Hosted Web store your adult attestation, field notes, relationships, AI readings, and cognitive profiles inside your primary PC Nimi Runtime's private app storage (`nimi-mediated-default`), isolated by Nimi account and app registration, and never uploaded to publisher or third-party servers.
- **Clean Slate**: You can clear all saved space data at any time via Inscape's *Settings & Local Data* panel. Pre-`0.1.9` native SQLite folders are not automatically imported.

---

## Release & Verification Status

- **Verified Publisher Release**: [v0.1.8](https://github.com/nimiplatform/nimiapp-inscape/releases/tag/v0.1.8)
- **Registry Admission**: [#80](https://github.com/nimiplatform/nimi-app-registry/pull/80) (macOS arm64 and Windows x64)
- **Recorded Toolchain Combination**: SDK 0.21.0, Kit/native 0.19.3, App Tools 0.12.1, Nimi Coding 0.6.5
- **Previously Recorded Platform Checks**: macOS arm64 Catalog install, local reflection generation, local SQLite persistence, and cold start recovery verified against Nimi Home. (Windows GUI execution marked as `NOT-VERIFIED` in automated CI).
