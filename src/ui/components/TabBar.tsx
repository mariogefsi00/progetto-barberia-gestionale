import type { ReactNode } from 'react';

export type Tab = 'oggi' | 'agenda' | 'incassi' | 'clienti';

const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const ICONE: Record<Tab, ReactNode> = {
  oggi: <svg viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  agenda: <svg viewBox="0 0 24 24" {...s}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  incassi: <svg viewBox="0 0 24 24" {...s}><path d="M5 20V12M10 20V6M15 20v-9M20 20V4" /></svg>,
  clienti: <svg viewBox="0 0 24 24" {...s}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.8c1.6.8 2.6 2.6 3 5.2" /></svg>,
};

const NOMI: Record<Tab, string> = { oggi: 'Oggi', agenda: 'Agenda', incassi: 'Incassi', clienti: 'Clienti' };

export default function TabBar({ attiva, onCambia }: { attiva: Tab; onCambia: (t: Tab) => void }) {
  return (
    <nav className="tabbar glass">
      {(Object.keys(NOMI) as Tab[]).map((t) => (
        <button key={t} className="tab" aria-current={t === attiva ? 'page' : undefined} onClick={() => onCambia(t)}>
          {ICONE[t]}
          {NOMI[t]}
        </button>
      ))}
    </nav>
  );
}
