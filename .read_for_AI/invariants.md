# Alik vs Alex — Invariants & Quality Gates

## Critical Invariants

1. **Svelte 5 Runes Only**: Never use Svelte 4 writable/readable stores in new code. Use `$state()`, `$derived()`, `$props()`.
2. **Headless Engine Independence**: `TDGameEngine` must never import DOM or Canvas APIs. It runs on pure mathematical steps `update(dt)`.
3. **Storage Isolation**: Never touch `window.localStorage` directly. Use `storage.get()`, `storage.set()`, `storage.remove()`.
4. **Content Security Policy**: Inline scripts must match sha256 hashes generated from `src/app.html`.
5. **No Raw Unvetted HTML**: Never use `{@html}` with user input or dynamic variables without vetting.
6. **WCAG 2.2 AA Accessibility**: All interactive buttons must have accessible names; game grid must support keyboard controls (WASD/arrows + Enter); screen reader live region must announce wave progress.
