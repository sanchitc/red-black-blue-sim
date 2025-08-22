import { computeProbabilities } from '../../core/engine';
import type { SessionState } from '../../core/types';

export default function DeckPanel({ state }: { state: SessionState }) {
  const probs = computeProbabilities(state.deck);
  const bar = (label: string, p: number, color: string) => (
    <div className="mb-2" key={label}>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span aria-label={`${label} probability`} className="font-mono">{(p*100).toFixed(1)}%</span>
      </div>
      <div className="w-full bg-gray-700 h-2 rounded">
        <div className="h-2 rounded" style={{ width: `${p*100}%`, background: color }} />
      </div>
    </div>
  );

  const regimeInfo = state.regime && state.regime.expiresAtRound && state.round < state.regime.expiresAtRound
    ? (
      <div className="text-xs text-blue-200 mt-2">
        Regime active (until round {state.regime.expiresAtRound}): {state.regime.fee ? `Fee ${(state.regime.fee*100).toFixed(1)}%` : ''} {state.regime.maxBetPctOfInitial ? `Max Bet ${(state.regime.maxBetPctOfInitial*100).toFixed(1)}% of C0` : ''}
      </div>
    ) : null;

  return (
    <div className="card p-4">
      <h2 className="text-lg font-semibold mb-2">Deck & Odds</h2>
      <div className="grid grid-cols-3 gap-4 text-center mb-3">
        <div><div className="text-2xl font-bold text-redC">{state.deck.red}</div><div className="text-xs text-gray-300">Red</div></div>
        <div><div className="text-2xl font-bold text-gray-200">{state.deck.black}</div><div className="text-xs text-gray-300">Black</div></div>
        <div><div className="text-2xl font-bold text-blueC">{state.deck.blue}</div><div className="text-xs text-gray-300">Blue</div></div>
      </div>
      {bar('Red', probs.red, '#D1495B')}
      {bar('Black', probs.black, '#9CA3AF')}
      {bar('Blue', probs.blue, '#0077B6')}
      <div className="mt-3 text-sm text-gray-300">
        Mode: <span className="font-mono">{state.config.deckMode}</span> | Fee: {(state.config.fee*100).toFixed(1)}%<br/>
        Reshuffle: <span className="font-mono">{state.config.reshuffleRule}</span>
        {regimeInfo}
      </div>
    </div>
  );
}
