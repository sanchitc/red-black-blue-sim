import { describe, it, expect } from 'vitest';
import { computeProbabilities, fairMultiplier, initSession, validateBet, drawCard, settle, checkMDD, maybeReshuffle, applyRegimeShiftIfAny } from './engine';
import type { SessionState } from './types';
import { createRNG } from './rng';

function basicConfig(overrides: Partial<SessionState['config']> = {}) {
  return {
    initialCapital: 1000,
    fee: 0.02,
    blueCards: 6,
    deckMode: 'BLUE_BARRIER' as const,
    reshuffleRule: 'EXHAUST' as const,
    maxDrawdownPct: 0.5,
    maxBetPctOfInitial: 0.1,
    ...overrides,
  };
}

describe('probabilities', () => {
  it('computes correct probabilities with blue > 0', () => {
    const state = initSession(basicConfig());
    state.deck = { red: 20, black: 22, blue: 6, total: 48, history: [] };
    const p = computeProbabilities(state.deck);
    expect(p.black).toBeCloseTo(22/48, 5);
    expect(p.red).toBeCloseTo(20/48, 5);
    expect(p.blue).toBeCloseTo(6/48, 5);
  });
});

describe('fair multiplier', () => {
  it('matches formula (1-f)*1/p', () => {
    const p = 0.4583333333;
    const f = 0.02;
    const M = fairMultiplier(p, f);
    expect(M).toBeCloseTo((1-f)*(1/p), 5);
  });
});

describe('bet validation and settlement rules', () => {
  it('rejects BLUE bet in BLUE_BARRIER', () => {
    const st = initSession(basicConfig({ deckMode: 'BLUE_BARRIER' }));
    const res = validateBet(st, { outcome: 'BLUE', stake: 10 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toMatch(/not allowed/);
  });

  it('allows BLUE bet in TRI_COLOR', () => {
    const st = initSession(basicConfig({ deckMode: 'TRI_COLOR' }));
    st.deck = { red: 26, black: 26, blue: 6, total: 58, history: [] };
    const res = validateBet(st, { outcome: 'BLUE', stake: 10 });
    expect(res.ok).toBe(true);
  });

  it('enforces profit pot cannot be staked', () => {
    const st = initSession(basicConfig());
    st.capital = 0;
    const res = validateBet(st, { outcome: 'BLACK', stake: 1 });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toMatch(/Insufficient capital|Bet exceeds cap/);
  });

  it('enforces bet cap based on C0 and current capital', () => {
    const st = initSession(basicConfig({ maxBetPctOfInitial: 0.1 })); // maxBet=100
    st.capital = 60;
    const res = validateBet(st, { outcome: 'BLACK', stake: 61 });
    expect(res.ok).toBe(false);
  });
});

describe('acceptance test #1', () => {
  it('BLACK bet 50 with R=20,K=22,U=6,f=0.02 blue barrier', () => {
    const st = initSession(basicConfig({ fee: 0.02, deckMode: 'BLUE_BARRIER' }));
    st.deck = { red: 20, black: 22, blue: 6, total: 48, history: [] };
    const val = validateBet(st, { outcome: 'BLACK', stake: 50 });
    expect(val.ok).toBe(true);
    if (!val.ok) return;
    const bet = val.preparedBet;
    expect(bet.multiplier).toBeCloseTo((1-0.02)*(1/(22/48)), 3);

    // Force draw BLACK using seeded RNG that selects an index < 22
    const rng = { float: () => 0.01, int: (max: number) => 0 }; // always first -> RED normally; but we want BLACK
    // We'll simulate by setting rng to index 20 (within black range)
    const rng2 = { float: () => 0.01, int: (max: number) => 20 }; // 0..19=>RED, 20..41=>BLACK w/ R=20
    const draw = rng2;

    const { drawn, nextDeck } = drawCard(st, draw);
    expect(drawn).toBe('BLACK');

    st.deck = nextDeck;
    const { nextState, result } = settle(st, drawn, bet);

    expect(result.win).toBe(true);
    // Capital unchanged, profit increases by stake*(M-1)
    const expectedProfit = Math.round(50*(bet.multiplier-1)*100)/100;
    expect(nextState.capital).toBe(1000);
    expect(nextState.profit).toBeCloseTo(expectedProfit, 3);
  });
});

describe('MDD stop', () => {
  it('ends when C <= 500 for C0=1000 and MDD=50%', () => {
    const st = initSession(basicConfig({ maxDrawdownPct: 0.5 }));
    st.capital = 500;
    const ended = checkMDD(st);
    expect(ended).toBe(true);
  });
});

describe('reshuffle rules', () => {
  it('EXHAUST reshuffles on empty deck', () => {
    const st = initSession(basicConfig({ reshuffleRule: 'EXHAUST' }));
    st.deck = { red: 0, black: 0, blue: 0, total: 0, history: [] };
    const next = maybeReshuffle(st);
    expect(next.deck.total).toBeGreaterThan(0);
  });

  it('ON_BLUE reshuffles when last draw was blue', () => {
    const st = initSession(basicConfig({ reshuffleRule: 'ON_BLUE' }));
    st.deck.history.push('U');
    st.results.push({ round: 1, drawn: 'BLUE', win: false, capitalAfter: 1000, profitAfter: 0 });
    const next = maybeReshuffle(st);
    expect(next.deck.total).toBeGreaterThan(0);
  });
});

describe('VOL_SHOCK', () => {
  it('sets a one-round regime override when blue appears', () => {
    const st = initSession(basicConfig({ deckMode: 'VOL_SHOCK' }));
    st.deck.history = [];
    st.round = 3;
    const s2 = applyRegimeShiftIfAny(st, 'BLUE');
    expect(s2.regime).toBeTruthy();
    expect(s2.regime?.expiresAtRound).toBe(4);
  });
});
