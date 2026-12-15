# Contributing to Cosmos Voyager

Thank you for contributing! This project maintains strict TypeScript discipline, automated testing for every feature, and scientific transparency.

## Development Setup

```bash
npm install
npm run dev
```

## Git Hooks (Husky)

Husky hooks are installed automatically via `npm run prepare`:

- **`.husky/pre-commit`**: Runs `lint-staged` (ESLint + Prettier on staged files) and `npm run typecheck`.
- **`.husky/pre-push`**: Runs `npm run validate:catalog`, `npm test`, and `npm run build`.

## Code & Testing Standards

1. **100% TypeScript:** Keep `src/core/` free of Three.js and React imports so physics and catalogs stay pure and testable.
2. **Every Functionality Needs Tests:** Add Vitest specs in `tests/` mirroring `src/` (`tests/core/`, `tests/engine/`, `tests/state/`, `tests/ui/`).
3. **Real Data & Epistemic Labels:** Every new celestial object in `src/core/catalog/` must include a `reference` citing its source dataset and declaring `'observed' | 'simulated' | 'theoretical'`.
4. **Verify Before Pushing:**
   ```bash
   npm run lint
   npm run format:check
   npm run typecheck
   npm run validate:catalog
   npm run test:coverage
   npm run build
   ```
