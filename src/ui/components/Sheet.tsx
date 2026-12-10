import type { ReactNode } from 'react';

export default function Sheet({
  aperto, titolo, onChiudi, children,
}: { aperto: boolean; titolo: string; onChiudi: () => void; children: ReactNode }) {
  if (!aperto) return null;
  return (
    <>
      <div className="sheet-sfondo" onClick={onChiudi} />
      <section className="sheet" role="dialog" aria-label={titolo}>
        <div className="sheet-maniglia" />
        <div className="sheet-testa">
          <h2>{titolo}</h2>
          <button className="chiudi" aria-label="Chiudi" onClick={onChiudi}>✕</button>
        </div>
        {children}
      </section>
    </>
  );
}
