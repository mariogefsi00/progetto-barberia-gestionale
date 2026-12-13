import type { ReactNode } from 'react';

/** Pannello che sale dal basso. Con `senzaTesta` il contenuto disegna da sé la sua intestazione. */
export default function Sheet({
  aperto, titolo, onChiudi, children, senzaTesta,
}: { aperto: boolean; titolo: string; onChiudi: () => void; children: ReactNode; senzaTesta?: boolean }) {
  if (!aperto) return null;
  return (
    <>
      <div className="sheet-sfondo" onClick={onChiudi} />
      <section className="sheet" role="dialog" aria-label={titolo}>
        <div className="sheet-maniglia" />
        {!senzaTesta && (
          <div className="sheet-testa">
            <h2>{titolo}</h2>
            <button className="chiudi" aria-label="Chiudi" onClick={onChiudi}>✕</button>
          </div>
        )}
        {children}
      </section>
    </>
  );
}
