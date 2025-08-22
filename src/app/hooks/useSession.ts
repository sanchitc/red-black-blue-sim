import { useAppStore } from '../store';
import { useMemo } from 'react';

export function useSession() {
  const session = useAppStore(s => s.session);
  const tryBet = useAppStore(s => s.tryBet);
  const startNew = useAppStore(s => s.startNew);
  const endSession = useAppStore(s => s.endSession);
  const saveLocal = useAppStore(s => s.saveLocal);
  const loadLocal = useAppStore(s => s.loadLocal);
  const feeNow = useAppStore(s => s.feeNow);
  const capPctNow = useAppStore(s => s.capPctNow);
  const toasts = useAppStore(s => s.toasts);
  const clearToasts = useAppStore(s => s.clearToasts);

  const drawdownPct = useMemo(() => {
    const c0 = session.config.initialCapital;
    return ((c0 - session.capital) / c0) || 0;
  }, [session]);

  return {
    session, tryBet, startNew, endSession, saveLocal, loadLocal, feeNow, capPctNow, drawdownPct, toasts, clearToasts
  };
}
