import type { ReactNode } from 'react';

export type Tab = 'oggi' | 'agenda' | 'incassi' | 'clienti';

const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ICONE: Record<Tab, ReactNode> = {
  oggi: <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>,
  agenda: <svg viewBox="0 0 24 24" {...s}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  incassi: <svg viewBox="0 0 24 24" {...s}><path d="M5 19v-6M10 19V8M15 19v-9M20 19V5" /></svg>,
  clienti: <svg viewBox="0 0 24 24" {...s}><circle cx="9" cy="8.5" r="3.3" /><path d="M3 19c.8-3.2 3.2-5 6-5s5.2 1.8 6 5" /><path d="M16 5.2a3.3 3.3 0 0 1 0 6.6M18.6 14.6c1.5.8 2.4 2.3 2.8 4.4" /></svg>,
};

const NOMI: Record<Tab, string> = { oggi: 'Oggi', agenda: 'Agenda', incassi: 'Incassi', clienti: 'Clienti' };

function Voce({ t, attiva, onCambia }: { t: Tab; attiva: Tab; onCambia: (t: Tab) => void }) {
  return (
    <button className="tab" aria-current={t === attiva ? 'page' : undefined} onClick={() => onCambia(t)}>
      {ICONE[t]}
      {NOMI[t]}
    </button>
  );
}

/** Barra in basso: due schede, il + grande al centro, due schede. */
export default function TabBar({ attiva, onCambia, onNuovo }: { attiva: Tab; onCambia: (t: Tab) => void; onNuovo?: () => void }) {
  return (
    <nav className="tabbar glass">
      <Voce t="oggi" attiva={attiva} onCambia={onCambia} />
      <Voce t="agenda" attiva={attiva} onCambia={onCambia} />
      <button className="piu" aria-label="Nuovo appuntamento" onClick={onNuovo}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      <Voce t="incassi" attiva={attiva} onCambia={onCambia} />
      <Voce t="clienti" attiva={attiva} onCambia={onCambia} />
    </nav>
  );
}
