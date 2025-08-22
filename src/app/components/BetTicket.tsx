import { useEffect, useMemo, useRef, useState } from 'react';
import { computeProbabilities, fairMultiplier } from '../../core/engine';
import type { Outcome, SessionState } from '../../core/types';

export default function BetTicket({
  state,
  onBet,
  feeNow,
  capPctNow,
}: {
  state: SessionState;
  onBet: (o: Outcome, stake: number) => { ok: boolean; reason?: string };
  feeNow: () => number;
  capPctNow: () => number;
}) {
  const [outcome, setOutcome] = useState<Outcome>('BLACK');
  const [stake, setStake] = useState<number>(10);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const probs = computeProbabilities(state.deck);
  const p = outcome === 'RED' ? probs.red : outcome === 'BLACK' ? probs.black : probs.blue;
  const fee = feeNow();
  const M = fairMultiplier(p, fee);

  const c0 = state.config.initialCapital;
  const maxByPct = Math.floor(capPctNow() * c0);
  const maxStake = Math.min(maxByPct, state.capital);
  const minStake = 1;

  const winText = `Profit Pot +${(stake * Math.max(M - 1, 0)).toFixed(2)}, Capital unchanged`;
  const ddIfLoss = (((c0 - (state.capital - stake)) / c0) * 100);
  const lossText = `Capital → ${state.capital - stake}, new drawdown: ${ddIfLoss.toFixed(1)}%`;

  const canBlue = state.config.deckMode === 'TRI_COLOR';

  const onSubmit = () => {
    const res = onBet(outcome, stake);
    if (!res.ok) {
      alert(res.reason);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSubmit();
    }
  };

  const selector = (val: Outcome, label: string, color: string, disabled?: boolean) => (
    <label className={`flex items-center gap-2 p-2 rounded cursor-pointer ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-800'}`}>
      <input
        type="radio"
        name="outcome"
        value={val}
        checked={outcome === val}
        onChange={() => setOutcome(val)}
        disabled={!!disabled}
        aria-label={`Bet on ${label}`}
        className="accent-blue-400"
      />
      <span className="font-medium" style={{ color }}>{label}</span>
    </label>
  );

  return (
    <div className="card p-4">
      <h2 className="text-lg font-semibold mb-2">Bet Ticket</h2>

      <div className="grid grid-cols-3 gap-2 mb-3" role="radiogroup" aria-label="Outcome selector">
        {selector('RED', 'Red', '#D1495B')}
        {selector('BLACK', 'Black', '#E5E7EB')}
        {selector('BLUE', 'Blue', '#0077B6', !canBlue)}
      </div>

      <div className="mb-2">
        <label htmlFor="stake" className="text-sm block mb-1">Stake (from Capital only)</label>
        <input
          id="stake"
          ref={inputRef}
          aria-label="Stake amount"
          type="number"
          min={minStake}
          max={maxStake}
          value={stake}
          onChange={(e) => setStake(Math.max(minStake, Math.min(maxStake, Number(e.target.value))))}
          onKeyDown={onKeyDown}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 focus:border-blue-300"
        />
        <div className="text-xs text-gray-400 mt-1">Min {minStake} | Max {maxStake}</div>
      </div>

      <div className="bg-gray-900 rounded-lg p-3 text-sm space-y-1">
        <div><span className="text-gray-400">Win:</span> {winText}</div>
        <div><span className="text-gray-400">Loss:</span> {lossText}</div>
        <div className="text-gray-400">Fee now: {(fee*100).toFixed(1)}% | Multiplier: {M.toFixed(3)}</div>
      </div>

      <button
        onClick={onSubmit}
        className="mt-3 w-full bg-accent text-black font-bold py-2 rounded-lg disabled:opacity-50"
        disabled={state.status !== 'READY'}
        aria-label="Place bet"
      >
        {state.status === 'READY' ? 'Place Bet (Enter)' : state.status}
      </button>
    </div>
  );
}
