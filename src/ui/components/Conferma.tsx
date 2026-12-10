import { useCallback, useRef, useState, type ReactNode } from 'react';

interface Richiesta {
  testo: string;
  dettaglio?: string;
  ok: string;
  pericolo: boolean;
}

/**
 * Conferma in stile app (sostituisce window.confirm, che alcuni browser bloccano).
 * Uso: const { chiedi, conferma } = useConferma(); ... {conferma} nel JSX;
 * if (await chiedi('Eliminare?')) ...
 */
export function useConferma(): {
  chiedi: (testo: string, opz?: { dettaglio?: string; ok?: string; pericolo?: boolean }) => Promise<boolean>;
  conferma: ReactNode;
} {
  const [richiesta, setRichiesta] = useState<Richiesta | null>(null);
  const risolvi = useRef<((v: boolean) => void) | null>(null);

  const chiedi = useCallback(
    (testo: string, opz: { dettaglio?: string; ok?: string; pericolo?: boolean } = {}) =>
      new Promise<boolean>((res) => {
        risolvi.current = res;
        setRichiesta({ testo, dettaglio: opz.dettaglio, ok: opz.ok ?? 'Conferma', pericolo: opz.pericolo ?? true });
      }),
    [],
  );

  const chiudi = (v: boolean) => {
    risolvi.current?.(v);
    risolvi.current = null;
    setRichiesta(null);
  };

  const conferma = richiesta && (
    <>
      <div className="sheet-sfondo" style={{ zIndex: 70 }} onClick={() => chiudi(false)} />
      <div className="conferma glass" role="alertdialog" aria-label={richiesta.testo}>
        <div style={{ fontWeight: 700, fontSize: 17 }}>{richiesta.testo}</div>
        {richiesta.dettaglio && <div style={{ color: 'var(--testo-2)', fontSize: 14, marginTop: 6 }}>{richiesta.dettaglio}</div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="bottone bottone-secondario" onClick={() => chiudi(false)}>Annulla</button>
          <button className={richiesta.pericolo ? 'bottone bottone-pericolo-pieno' : 'bottone'} aria-label={richiesta.ok} onClick={() => chiudi(true)}>
            {richiesta.ok}
          </button>
        </div>
      </div>
    </>
  );

  return { chiedi, conferma };
}
