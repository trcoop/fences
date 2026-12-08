# Fences

Design: `docs/superpowers/specs/2026-12-07-fences-design.md`

## Code
- Small, reusable UI components; one responsibility per file.
- Modular design: `src/engine/` is plain TypeScript with no DOM or React.
- Shared logic goes in hooks or modules, not copied between components.
- Test engine and storage behavior first.

## Commands
`npm test`, `npm run build`. Pushing to `main` deploys to GitHub Pages.
