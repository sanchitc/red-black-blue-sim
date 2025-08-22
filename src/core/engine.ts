import { Bet, Config, DeckMode, DeckState, Outcome, Regime, RoundResult, SessionState } from './types';

export function makeDeck(config: Config): DeckState {
  const base = { red: 26, black: 26, blue: 0 };
  const withBlue = (config.deckMode === 'TRI_COLOR' || config.deckMode === 'BLUE_BARRIER' || config.deckMode === 'VOL_SHOCK');
  const blue = withBlue ? config.blueCards : 0;
  const deck: DeckState = {
    red: base.red,
    black: base.black,
    blue,
    total: base.red + base.black + blue,
    history: [],
  };
  return deck;
}

export function computeProbabilities(deck: DeckState): { red: number; black: number; blue: number } {
  const N = Math.max(deck.total, 0);
  if (N === 0) return { red: 0, black: 0, blue: 0 };
  return {
    red: deck.red / N,
    black: deck.black / N,
    blue: deck.blue / N,
  };
}

export function fairMultiplier(p: number, fee: number): number {
  if (p <= 0) return 0;
  return (1 - fee) * (1 / p);
}

export function initSession(config: Config, seed?: string): SessionState {
  const deck = makeDeck(config);
  return {
    config,
    capital: config.initialCapital,
    profit: 0,
    round: 0,
    status: 'READY',
    deck,
    results: [],
    regime: undefined,
  };
}

function allowedToBetBlue(mode: DeckMode): boolean {
  return mode === 'TRI_COLOR';
}

export function currentFee(state: SessionState): number {
  const base = state.config.fee;
  const r = state.regime;
  if (!r) return base;
  if (r.expiresAtRound && state.round >= r.expiresAtRound) return base;
  return r.fee ?? base;
}

export function currentMaxBetPctOfInitial(state: SessionState): number {
  const base = state.config.maxBetPctOfInitial;
  const r = state.regime;
  if (!r) return base;
  if (r.expiresAtRound && state.round >= r.expiresAtRound) return base;
  return r.maxBetPctOfInitial ?? base;
}

export function maxBetAbsolute(state: SessionState): number {
  const capPct = currentMaxBetPctOfInitial(state);
  const cap = Math.floor(capPct * state.config.initialCapital);
  return Math.min(cap, state.capital);
}

export function validateBet(
  state: SessionState,
  bet: { outcome: Outcome; stake: number }
): { ok: true; preparedBet: Bet } | { ok: false; reason: string } {
  if (state.status === 'ENDED') {
    return { ok: false, reason: 'Session ended.' };
  }
  if (state.status !== 'READY' && state.status !== 'AWAIT_BET') {
    return { ok: false, reason: 'Not ready for betting.' };
  }
  if (bet.stake < 1) return { ok: false, reason: 'Minimum bet is 1.' };
  const cap = maxBetAbsolute(state);
  if (bet.stake > cap) {
    return { ok: false, reason: `Bet exceeds cap. Max allowed now is ${cap}.` };
  }
  if (bet.stake > state.capital) {
    return { ok: false, reason: 'Insufficient capital (profits are locked).' };
  }
  if (bet.outcome === 'BLUE' && !allowedToBetBlue(state.config.deckMode)) {
    return { ok: false, reason: 'Blue bet not allowed in this mode.' };
  }
  const probs = computeProbabilities(state.deck);
  const p =
    bet.outcome === 'RED'
      ? probs.red
      : bet.outcome === 'BLACK'
      ? probs.black
      : probs.blue;
  if (p <= 0) return { ok: false, reason: 'No probability mass for selected color.' };

  const fee = currentFee(state);
  const multiplier = fairMultiplier(p, fee);
  const preparedBet: Bet = {
    outcome: bet.outcome,
    stake: Math.floor(bet.stake),
    pAtBet: p,
    feeAtBet: fee,
    multiplier,
    round: state.round + 1,
  };
  return { ok: true, preparedBet };
}

export function placeBet(state: SessionState, _preparedBet: Bet): SessionState {
  // move to drawing state; the UI coordinates drawCard + settle
  return { ...state, status: 'DRAWING' };
}

export type RNG = { float: () => number; int: (max: number) => number };

export function drawCard(state: SessionState, rng: RNG): { drawn: Outcome; nextDeck: DeckState } {
  const N = state.deck.total;
  if (N <= 0) {
    // No cards left; consider reshuffle or treat as no-op
    return { drawn: 'RED', nextDeck: state.deck };
  }
  const rCount = state.deck.red;
  const kCount = state.deck.black;
  const uCount = state.deck.blue;

  const r = rng.int(N); // [0, N)
  let drawn: Outcome;
  if (r < rCount) drawn = 'RED';
  else if (r < rCount + kCount) drawn = 'BLACK';
  else drawn = 'BLUE';

  const next = {
    red: rCount - (drawn === 'RED' ? 1 : 0),
    black: kCount - (drawn === 'BLACK' ? 1 : 0),
    blue: uCount - (drawn === 'BLUE' ? 1 : 0),
    total: N - 1,
    history: state.deck.history.concat(drawn === 'RED' ? 'R' : drawn === 'BLACK' ? 'K' : 'U'),
  };
  return { drawn, nextDeck: next };
}

function isWin(mode: DeckMode, bet: Bet, drawn: Outcome): boolean {
  if (mode === 'TRI_COLOR') {
    return bet.outcome === drawn;
  }
  // CLASSIC and BLUE_BARRIER and VOL_SHOCK: only red/black bets valid; blue causes loss
  if (drawn === 'BLUE') return false;
  return bet.outcome === drawn;
}

export function settle(
  state: SessionState,
  drawn: Outcome,
  preparedBet: Bet
): { nextState: SessionState; result: RoundResult } {
  const win = isWin(state.config.deckMode, preparedBet, drawn);
  let capital = state.capital;
  let profit = state.profit;

  if (win) {
    const netProfit = Math.round(preparedBet.stake * (preparedBet.multiplier - 1) * 100) / 100;
    profit += netProfit;
    // capital unchanged on win (stake is returned)
  } else {
    capital -= preparedBet.stake;
  }

  const result: RoundResult = {
    round: preparedBet.round,
    drawn,
    bet: preparedBet,
    win,
    capitalAfter: capital,
    profitAfter: profit,
  };

  let nextState: SessionState = {
    ...state,
    capital,
    profit,
    round: state.round + 1,
    deck: state.deck, // replaced shortly by caller with drawCard's deck
    results: state.results.concat(result),
    status: 'READY',
  };

  // MDD check
  if (checkMDD(nextState)) {
    nextState = { ...nextState, status: 'ENDED' };
  }

  return { nextState, result };
}

export function checkMDD(state: SessionState): boolean {
  const c0 = state.config.initialCapital;
  const dd = (c0 - state.capital) / c0;
  return dd >= state.config.maxDrawdownPct;
}

export function applyRegimeShiftIfAny(state: SessionState, drawn: Outcome): SessionState {
  if (state.config.deckMode !== 'VOL_SHOCK') return state;
  if (drawn !== 'BLUE') return state;

  const nextRound = state.round + 1;

  // Deterministic pick: based on parity of history length
  const chooseFee = (state.deck.history.length % 2 === 0);

  const override: Regime = chooseFee
    ? { fee: state.config.fee + 0.02, expiresAtRound: nextRound }
    : { maxBetPctOfInitial: state.config.maxBetPctOfInitial * 0.5, expiresAtRound: nextRound };

  return { ...state, regime: override };
}

export function maybeReshuffle(state: SessionState): SessionState {
  const rule = state.config.reshuffleRule;
  const initialDeck = makeDeck(state.config);

  const lastResult = state.results[state.results.length - 1];
  const lastDrawn = lastResult?.drawn;

  if (rule === 'EXHAUST') {
    if (state.deck.total <= 0) {
      return { ...state, deck: initialDeck };
    }
    return state;
  }
  if (rule === 'THRESHOLD') {
    const threshold = state.config.reshuffleThreshold ?? 10;
    if (state.deck.total < threshold) {
      return { ...state, deck: initialDeck };
    }
    return state;
  }
  if (rule === 'ON_BLUE') {
    if (lastDrawn === 'BLUE') {
      return { ...state, deck: initialDeck };
    }
    return state;
  }
  return state;
}

export function serializeSession(state: SessionState): string {
  return JSON.stringify(state);
}

export function deserializeSession(s: string): SessionState {
  const obj = JSON.parse(s);
  return obj as SessionState;
}
