export type DeckMode = 'CLASSIC' | 'BLUE_BARRIER' | 'TRI_COLOR' | 'VOL_SHOCK';
export type Outcome = 'RED' | 'BLACK' | 'BLUE';

export interface Config {
  initialCapital: number;          // C0
  fee: number;                     // 0..1
  blueCards: number;               // B
  deckMode: DeckMode;
  reshuffleRule: 'EXHAUST'|'THRESHOLD'|'ON_BLUE';
  reshuffleThreshold?: number;
  maxDrawdownPct: number;          // e.g., 0.5
  maxBetPctOfInitial: number;      // e.g., 0.1
}

export interface DeckState {
  red: number; black: number; blue: number;
  total: number;                    // derived
  history: ('R'|'K'|'U')[];
}

export interface Bet {
  outcome: Outcome;
  stake: number;
  pAtBet: number;                   // probability snapshot used at placement
  feeAtBet: number;
  multiplier: number;               // (1-feeAtBet)*(1/pAtBet)
  round: number;
}

export interface RoundResult {
  round: number;
  drawn: Outcome;
  bet?: Bet;
  win: boolean;
  capitalAfter: number;
  profitAfter: number;
}

export interface Regime {
  fee?: number;                     // temporary override for VOL_SHOCK
  maxBetPctOfInitial?: number;      // temporary override
  expiresAtRound?: number;
}

export interface SessionState {
  config: Config;
  capital: number;                  // C
  profit: number;                   // P
  round: number;
  status: 'READY' | 'AWAIT_BET' | 'DRAWING' | 'ENDED';
  deck: DeckState;
  results: RoundResult[];
  regime?: Regime;
}
