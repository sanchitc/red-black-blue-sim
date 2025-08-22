import DeckPanel from './components/DeckPanel';
import BetTicket from './components/BetTicket';
import RiskPanel from './components/RiskPanel';
import SummaryModal from './components/SummaryModal';
import { useSession } from './hooks/useSession';
import { useEffect, useState } from 'react';
import '../styles/index.css';
import { Settings2, Save, Download, PlusCircle, Power, RefreshCw } from 'lucide-react';
import type { Config } from '../core/types';

const PRESETS: Record<string, Partial<Config>> = {
  Beginner: { fee: 0.01, blueCards: 0, maxDrawdownPct: 0.60, maxBetPctOfInitial: 0.05, reshuffleRule: 'EXHAUST', deckMode: 'CLASSIC' },
  Intermediate: { fee: 0.02, blueCards: 6, maxDrawdownPct: 0.50, maxBetPctOfInitial: 0.10, reshuffleRule: 'EXHAUST', deckMode: 'BLUE_BARRIER' },
  Advanced: { fee: 0.03, blueCards: 13, maxDrawdownPct: 0.40, maxBetPctOfInitial: 0.10, reshuffleRule: 'EXHAUST', deckMode: 'TRI_COLOR' },
};

export default function App() {
  const { session, tryBet, startNew, endSession, saveLocal, loadLocal, feeNow, capPctNow, toasts, clearToasts } = useSession();
  const [summaryOpen, setSummaryOpen] = useState(false);

  const onNew = (preset: keyof typeof PRESETS) => {
    const c = { ...session.config, ...PRESETS[preset] };
    startNew(c, undefined);
  };

  const onCloseSummary = () => {
    // Keep ENDED session but allow closing the modal
    clearToasts();
    setSummaryOpen(false);
  };

  useEffect(() => {
    if (session.status === 'ENDED') {
      setSummaryOpen(true);
    }
  }, [session.status]);

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6 space-y-4">
      <header className="sticky top-0 z-40 -mx-4 md:-mx-6 px-4 md:px-6 py-3 backdrop-blur supports-[backdrop-filter]:bg-black/40 bg-black/30 border-b border-gray-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg sm:text-xl md:text-2xl font-extrabold tracking-tight">Red/Black/Blue — Probabilistic Betting Simulator</h1>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <label className="sr-only" htmlFor="preset">Mode preset</label>
              <select
                id="preset"
                aria-label="Mode preset"
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm hover:border-gray-600 focus:border-blue-300"
                onChange={(e) => onNew(e.target.value as keyof typeof PRESETS)}
                defaultValue=""
              >
                <option value="" disabled>Presets</option>
                {Object.keys(PRESETS).map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <button className="btn" onClick={() => startNew(session.config)} aria-label="New Session"><PlusCircle size={16}/> <span className="hidden sm:inline">New</span></button>
            <button className="btn" onClick={endSession} aria-label="End Session"><Power size={16}/> <span className="hidden sm:inline">End</span></button>
            <button className="btn" onClick={saveLocal} aria-label="Save Session"><Save size={16}/> <span className="hidden sm:inline">Save</span></button>
            <button className="btn" onClick={loadLocal} aria-label="Load Session"><Download size={16}/> <span className="hidden sm:inline">Load</span></button>
          </div>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <DeckPanel state={session} />
        <BetTicket state={session} onBet={tryBet} feeNow={feeNow} capPctNow={capPctNow} />
        <RiskPanel state={session} />
      </main>

      {toasts.map(t => (
        <div className="toast" key={t.id} role="status" aria-live="polite">{t.text}</div>
      ))}

      <SummaryModal state={session} open={summaryOpen} onClose={onCloseSummary} />
    </div>
  );
}
