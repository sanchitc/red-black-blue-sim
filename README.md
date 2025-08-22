# Red/Black/Blue – Probabilistic Betting Simulator

A production‑ready web game that teaches trading fundamentals: risk, position sizing, and drawdown discipline.

## Tech Stack
- React 18 + TypeScript + Vite
- Zustand for state
- Tailwind CSS for styling
- Chart.js (react-chartjs-2) for charts
- lucide-react for icons
- Vitest + RTL for tests
- ESLint + Prettier for code quality

## Install & Run
```bash
pnpm i   # or npm i / yarn
pnpm dev # or npm run dev / yarn dev
```

## Build
```bash
pnpm build
pnpm preview
```

## Test
```bash
pnpm test
```

## Game Rules
- Initial Capital C0; Active Capital C; Profit Pot P (locked; cannot be staked).
- Bets come from C only. On win: stake returned to C and net profit to P. On loss: stake deducted from C.
- Max Drawdown stop: end when (C0 − C)/C0 ≥ MDD%.
- Bet cap: min 1; max = min(maxBetPctOfInitial × C0, C).
- Finite deck without replacement; live probabilities each round.
- Modes:
  - CLASSIC: 26 Red, 26 Black
  - BLUE_BARRIER: add B blue cards; blue causes R/K bets to lose
  - TRI_COLOR: add B blue, user may bet blue
  - VOL_SHOCK: like BLUE_BARRIER but blue triggers a one‑round regime shift (fee+2% or cap×0.5)

## Pricing & Payouts
- With remaining counts R,K,U and N=R+K+U: p(R)=R/N, p(K)=K/N, p(U)=U/N
- House fee f on total return
- Multiplier M = (1−f)×(1/p)
- Net profit on win: stake×(M−1)

## Reshuffle Policies
- EXHAUST, THRESHOLD (N<threshold), ON_BLUE

## Determinism
- RNG uses `window.crypto.getRandomValues` in production and a seedable PRNG for tests.
- Add `?seed=abc` to the URL for demo determinism.

## Files
- `src/core`: pure, fully unit-tested logic; no DOM access.
- `src/app`: React UI consuming the core via Zustand.
- `src/dev/strategyRunner.ts`: dev-only strategy simulation (not wired to UI).

## Acceptance Tests Map
- Implemented in `src/core/engine.test.ts`, covering:
  1) Probability & multiplier math
  2) Settlement and capital/profit separation
  3) Drawdown stop
  4) Mode constraints (BLUE_BARRIER rejects BLUE)
  5) Reshuffle rules
  6) VOL_SHOCK overrides

## Accessibility
- Keyboard-first: stake input focuses on load and Enter submits the bet.
- ARIA labels on controls.
- Colorblind-friendly palette + numeric labels.

## Notes
- The UI displays live odds, bet constraints, and educative outcome preview.
- Session Save/Load via localStorage.
- Session Summary modal shows hit rate, EV vs realized, and a simple Sharpe-like score.
