import { LockKeyhole } from 'lucide-react';
import type { SessionState } from '../../core/types';
import ChartCard from './ChartCard';

export default function RiskPanel({ state }: { state: SessionState }) {
  const c0 = state.config.initialCapital;
  const dd = ((c0 - state.capital) / c0) * 100;
  const labels = state.results.map(r => r.round.toString());
  const capitalSeries = state.results.map(r => r.capitalAfter);
  const profitSeries = state.results.map(r => r.profitAfter);
  const betPctSeries = state.results.map(r => (r.bet ? (r.bet.stake / c0) * 100 : 0));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card p-4">
          <div className="text-xs text-gray-400">Capital</div>
          <div className="text-2xl font-bold">{state.capital.toFixed(2)}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-gray-400">Profit Pot <LockKeyhole className="inline ml-1" size={16} aria-hidden="true" /><span className="sr-only">Profits cannot be staked</span></div>
          <div className="text-2xl font-bold">{state.profit.toFixed(2)}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-gray-400">Drawdown</div>
          <div className="text-2xl font-bold">{dd.toFixed(1)}%</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-gray-400">Bet Cap</div>
          <div className="text-2xl font-bold">{Math.min(Math.floor(state.config.maxBetPctOfInitial*state.config.initialCapital), state.capital)}</div>
        </div>
      </div>

      <ChartCard
        title="Equity & Profit"
        labels={labels}
        series={[
          { label: 'Capital', data: capitalSeries, color: '#60A5FA' },
          { label: 'Profit', data: profitSeries, color: '#34D399' },
        ]}
      />

      <ChartCard
        title="Bet Size (% of C0)"
        labels={labels}
        series={[
          { label: 'Bet %', data: betPctSeries, color: '#FBBF24' },
        ]}
      />
    </div>
  );
}
