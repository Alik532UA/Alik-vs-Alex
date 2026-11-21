# Alik vs Alex — AI Quick Context Summary

## Quick Overview

- **Name**: Alik vs Alex (Space Colony Tower Defense)
- **Tech Stack**: SvelteKit 3, Svelte 5 Runes, TypeScript strict, Tailwind CSS v4, HTML5 Canvas 2D.
- **Hosting**: GitHub Pages (`https://alik532ua.github.io/Alik-vs-Alex/`) with adapter-static (`404.html` fallback).
- **Storage Prefix**: `alikvsalex_` (all `localStorage` calls go through `src/lib/services/storage.ts`).
- **Languages**: `uk` (default) & `en`. Strict prohibition of Russian (`ru`).

## Key Code Locations

- Headless Simulation Engine: `src/lib/game/engine.ts`
- State & Controller: `src/lib/game/state.svelte.ts`
- Tactical Maps & Waypoints: `src/lib/game/maps.ts`
- Wave & Custom Scenario Generators: `src/lib/game/waves.ts`, `src/lib/game/customScenarios.ts`
- Procedural Audio: `src/lib/game/audio.ts`
- Accessibility Manager: `src/lib/game/a11y.ts`
- Storage Facade: `src/lib/services/storage.ts`
- Error Fallback Boundary: `src/lib/components/ErrorFallback.svelte`
