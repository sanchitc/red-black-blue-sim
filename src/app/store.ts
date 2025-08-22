import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { initSession, validateBet, placeBet, drawCard, settle, maybeReshuffle, applyRegimeShiftIfAny, currentFee, currentMaxBetPctOfInitial } from '../core/engine';
import type { Bet, Config, Outcome, SessionState } from '../core/types';
import { createRNG } from '../core/rng';

type UIToast = { id: number; text: string; kind: 'win'|'loss'|'info' };

interface AppState {
  session: SessionState;
  rngSeed?: string;
  rng: ReturnType<typeof createRNG>;
  toasts: UIToast[];
  startNew: (config: Config, seed?: string) => void;
  endSession: () => void;
  tryBet: (outcome: Outcome, stake: number) => { ok: boolean; reason?: string };
  feeNow: () => number;
  capPctNow: () => number;
  saveLocal: () => void;
  loadLocal: () => void;
  clearToasts: () => void;
}

const defaultConfig: Config = {
  initialCapital: 1000,
  fee: 0.02,
  blueCards: 6,
  deckMode: 'BLUE_BARRIER',
  reshuffleRule: 'EXHAUST',
  maxDrawdownPct: 0.5,
  maxBetPctOfInitial: 0.1,
};

function parseSeed(): string | undefined {
  const u = new URL(window.location.href);
  const s = u.searchParams.get('seed');
  return s ?? undefined;
}

export const useAppStore = create<AppState>()(devtools((set, get) => {
  const seed = parseSeed();
  const session = initSession(defaultConfig, seed);
  const rng = createRNG(seed);

  return {
    session,
    rngSeed: seed,
    rng,
    toasts: [],
    startNew: (config: Config, seed?: string) => {
      const s = initSession(config, seed);
      set({ session: s, rngSeed: seed, rng: createRNG(seed) });
    },
    endSession: () => {
      const st = get().session;
      set({ session: { ...st, status: 'ENDED' } });
    },
    tryBet: (outcome: Outcome, stake: number) => {
      const state = get().session;
      const res = validateBet(state, { outcome, stake });
      if (!res.ok) return { ok: false, reason: res.reason };
      const bet = res.preparedBet;
      // transition to drawing
      let s = placeBet(state, bet);
      // draw
      const { drawn, nextDeck } = drawCard({ ...s, deck: state.deck }, get().rng);
      // settle
      s = { ...s, deck: nextDeck };
      const settled = settle(s, drawn, bet);
      s = { ...settled.nextState, deck: nextDeck };

      // VOL_SHOCK regime
      s = applyRegimeShiftIfAny(s, drawn);

      // Reshuffle
      s = maybeReshuffle(s);

      // Update status if ended
      set({ session: s });

      // Add toast
      const text = settled.result.win
        ? `WIN +${(Math.round(bet.stake*(bet.multiplier-1)*100)/100).toFixed(2)} | Drawn ${drawn}`
        : `LOSS -${bet.stake} | Drawn ${drawn}`;
      const kind = settled.result.win ? 'win' : 'loss';
      const toast = { id: Date.now(), text, kind } as UIToast;
      set({ toasts: get().toasts.concat(toast) });
      setTimeout(() => {
        set({ toasts: get().toasts.filter(t => t.id !== toast.id) });
      }, 2000);

      return { ok: true };
    },
    feeNow: () => currentFee(get().session),
    capPctNow: () => currentMaxBetPctOfInitial(get().session),
    saveLocal: () => {
      localStorage.setItem('rbb-session', JSON.stringify(get().session));
    },
    loadLocal: () => {
      const raw = localStorage.getItem('rbb-session');
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        set({ session: parsed });
      } catch {}
    },
    clearToasts: () => set({ toasts: [] }),
  };
}));
