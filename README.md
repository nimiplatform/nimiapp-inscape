# Inscape · 心相

Start with a field note about a real event. Use **Inner Roundtable** to examine a decision from eight perspectives, or **Between Us** to revisit a conversation. In **About Me**, review which observations led to a suggested profile change before accepting it.

[User guide](NIMI_APP.md) · [中文使用指南](NIMI_APP.zh-CN.md)

## Local reflection and privacy

Inscape is for adults aged 18 and over. Notes and relationship entries can be written without AI. For an interpretation, choose a local text model on your primary PC with the Nimi button on the side. There is no automatic switch to a cloud service.

The confirmation of age, notes, relationships, readings and profile are held on the primary PC, isolated by account and app registration. Review each change before accepting it. Deleting a record and clearing the entire space have different effects. Native SQLite folders from before `0.1.9` are not imported automatically.

## Development

Use the Node and pnpm versions declared in `package.json`. Install with `pnpm install --frozen-lockfile`. Start Nimi Home, sign in and enable Developer Mode. Run `pnpm dev` for the desktop view or `pnpm run dev:web` for the browser. Reuse the same registration when testing saved notes.

Run `pnpm run typecheck`, `pnpm test`, `pnpm run check:i18n`, `pnpm run lint` and `pnpm exec nimi-app check --production`. Use `pnpm run build` and `pnpm run build:web:release` for the desktop and web assets. Check that writing a note, pausing reflection and reviewing the deletion prompt work without a model.

Earlier release links  [v0.1.8](https://github.com/nimiplatform/nimiapp-inscape/releases/tag/v0.1.8) · [#80](https://github.com/nimiplatform/nimi-app-registry/pull/80)
