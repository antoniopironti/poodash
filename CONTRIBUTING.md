# Contributing to Poo Dash!

## Prerequisites

- Node.js >= 22
- npm >= 10

## Getting started

```bash
git clone https://github.com/antoniopironti/poodash.git
cd poodash
npm install
npm run dev      # dev server at localhost:5173
```

## Testing

```bash
npm test          # run all unit tests (vitest)
npx tsc --noEmit  # type check
npm run build     # full production build -> dist/poodash.html
```

All three must pass before submitting a PR. The CI pipeline will verify them automatically.

## Making changes

- Each PR should be a discrete, reviewable set of changes.
- Pure logic (RaceController, ObstacleSpawner, etc.) must have unit tests.
- Phaser-dependent scene code doesn't need unit tests.
- Run `npm test` and `npx tsc --noEmit` before pushing.

## Submitting a PR

1. Fork the repo and create a branch from `main`.
2. Make your changes, add or update tests as needed.
3. Ensure CI passes.
4. Open a pull request — the template will guide you through the description.
