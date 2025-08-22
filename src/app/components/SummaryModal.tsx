import type { SessionState } from '../../core/types';

function mean(xs: number[]) { return xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : 0; }
function stdev(xs: number[]) {
  const m = mean(xs);
  const v = mean(xs.map(x => (x-m)*(x-m)));
  return Math.sqrt(v);
}

export default function SummaryModal({ state, open = true, onClose }: { state: SessionState; open?: boolean; onClose: () => void }) {
  if (state.status !== 'ENDED' || !open) return null;
  const N = state.results.length;
  const wins = state.results.filter(r => r.win).length;
  const hitRate = N ? (wins/N)*100 : 0;
  const pnl = state.results.map(r => {
    if (!r.bet) return 0;
    return r.win ? r.bet.stake*(r.bet.multiplier-1) : -r.bet.stake;
  });
  const riskScore = (mean(pnl) / Math.max(stdev(pnl), 1e-9));

  // Expected value approximation (using pAtBet * stake*(M-1) - (1-p)*stake)
  const evs = state.results.map(r => {
    if (!r.bet) return 0;
    const p = r.bet.pAtBet;
    const M = r.bet.multiplier;
    return p * r.bet.stake * (M - 1) - (1 - p) * r.bet.stake;
  });
  const avgEV = mean(evs);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4">
      <div className="card p-6 max-w-xl w-full">
        <h2 className="text-xl font-bold mb-2">Session Summary</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-gray-900 rounded-lg p-3">Final Profit Pot: <span className="font-bold">{state.profit.toFixed(2)}</span></div>
          <div className="bg-gray-900 rounded-lg p-3">Ending Capital: <span className="font-bold">{state.capital.toFixed(2)}</span></div>
          <div className="bg-gray-900 rounded-lg p-3">Max Drawdown: <span className="font-bold">{(((state.config.initialCapital - Math.min(...state.results.map(r => r.capitalAfter), state.config.initialCapital)))/state.config.initialCapital*100||0).toFixed(1)}%</span></div>
          <div className="bg-gray-900 rounded-lg p-3">Hit rate: <span className="font-bold">{hitRate.toFixed(1)}%</span></div>
          <div className="bg-gray-900 rounded-lg p-3">Average EV / round: <span className="font-bold">{avgEV.toFixed(2)}</span></div>
          <div className="bg-gray-900 rounded-lg p-3">Risk Score (Sharpe-like): <span className="font-bold">{riskScore.toFixed(2)}</span></div>
        </div>
        <div className="text-right mt-4">
          <button onClick={onClose} className="btn bg-accent text-black border-transparent hover:opacity-95">Close</button>
        </div>
      </div>
    </div>
  );
}
