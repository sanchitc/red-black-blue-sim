// Dev tool: simulate 1000 rounds with 2% of C0 per bet (on Black) to compare EV vs realized.
import { initSession, validateBet, placeBet, drawCard, settle } from '../core/engine';
import { createRNG } from '../core/rng';

export function runSimulation(seed = 'demo') {
  const config = {
    initialCapital: 1000,
    fee: 0.02,
    blueCards: 6,
    deckMode: 'BLUE_BARRIER' as const,
    reshuffleRule: 'EXHAUST' as const,
    maxDrawdownPct: 0.8,
    maxBetPctOfInitial: 0.1,
  };
  let state = initSession(config, seed);
  const rng = createRNG(seed);
  const rounds = 1000;
  const stake = Math.floor(0.02 * config.initialCapital);

  let ev = 0; let realized = 0;
  for (let i=0;i<rounds;i++) {
    const val = validateBet(state, { outcome: 'BLACK', stake });
    if (!val.ok) break;
    const bet = val.preparedBet;
    state = placeBet(state, bet);
    const { drawn, nextDeck } = drawCard(state, rng);
    state = { ...state, deck: nextDeck };
    const { nextState } = settle(state, drawn, bet);
    ev += bet.pAtBet * (bet.stake * (bet.multiplier - 1)) - (1 - bet.pAtBet) * bet.stake;
    realized += (drawn === 'BLACK') ? bet.stake * (bet.multiplier - 1) : -bet.stake;
    state = nextState;
    if (state.status === 'ENDED') break;
  }
  // eslint-disable-next-line no-console
  console.log('EV:', ev.toFixed(2), 'Realized:', realized.toFixed(2));
}
