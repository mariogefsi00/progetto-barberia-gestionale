import { useRef, useState } from 'react';
import { formatEuro, parseImporto } from '../../domain/soldi';

type MetodoPagamento = 'contanti' | 'carta' | null;
type Fase = { tipo: 'importo' } | { tipo: 'personalizza' } | { tipo: 'metodo'; cent: number } | { tipo: 'conferma-x' };

interface Props {
  onScelto: (cent: number, metodo: MetodoPagamento) => void | Promise<void>;
  /** se presente mostra la ✕ rossa */
  onAnnulla?: () => void;
  testoAnnulla?: string;
}

/** Pillole Free · 5 € · 10 € · … · ✕, poi Contanti / Carta. */
export default function ScegliImporto({ onScelto: onSceltoProp, onAnnulla, testoAnnulla }: Props) {
  const [fase, setFase] = useState<Fase>({ tipo: 'importo' });
  // Evita doppi salvataggi con un doppio tocco veloce.
  const inCorso = useRef(false);
  const [occupato, setOccupato] = useState(false);
  const onScelto = async (cent: number, metodo: MetodoPagamento) => {
    if (inCorso.current) return;
    inCorso.current = true;
    setOccupato(true);
    try {
      await onSceltoProp(cent, metodo);
    } finally {
      inCorso.current = false;
      setOccupato(false);
    }
  };
  const [testo, setTesto] = useState('');
  const [errore, setErrore] = useState(false);

  if (fase.tipo === 'metodo') {
    return (
      <div className="pills">
        <button className="pill" aria-label="Indietro" onClick={() => setFase({ tipo: 'importo' })}>‹</button>
        <span className="pill pill-on numero">{formatEuro(fase.cent)}</span>
        <button className="pill" disabled={occupato} onClick={() => onScelto(fase.cent, 'contanti')}>Contanti</button>
        <button className="pill" disabled={occupato} onClick={() => onScelto(fase.cent, 'carta')}>Carta</button>
      </div>
    );
  }

  if (fase.tipo === 'personalizza') {
    const avanti = () => {
      const cent = parseImporto(testo);
      if (cent === null) return setErrore(true);
      setErrore(false);
      setFase({ tipo: 'metodo', cent });
    };
    return (
      <div>
        <div className="pills" style={{ flexWrap: 'nowrap' }}>
          <input
            className="campo"
            aria-label="Importo"
            inputMode="decimal"
            placeholder="Es. 7,50"
            autoFocus
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && avanti()}
            style={{ padding: '8px 12px', fontSize: 16 }}
          />
          <button className="pill" onClick={() => setFase({ tipo: 'importo' })}>Indietro</button>
          <button className="pill pill-on" onClick={avanti}>Avanti</button>
        </div>
        {errore && <div className="errore">Importo non valido</div>}
      </div>
    );
  }

  if (fase.tipo === 'conferma-x') {
    return (
      <div>
        <div style={{ fontSize: 14, marginBottom: 8 }}>{testoAnnulla}</div>
        <div className="pills">
          <button className="pill" onClick={() => setFase({ tipo: 'importo' })}>Indietro</button>
          <button className="pill pill-x" onClick={onAnnulla}>Elimina</button>
        </div>
      </div>
    );
  }

  return (
    <div className="pills">
      <button className="pill pill-free" disabled={occupato} onClick={() => onScelto(0, null)}>Free</button>
      <button className="pill" onClick={() => setFase({ tipo: 'metodo', cent: 500 })}>5 €</button>
      <button className="pill" onClick={() => setFase({ tipo: 'metodo', cent: 1000 })}>10 €</button>
      <button className="pill" aria-label="Personalizza" onClick={() => { setTesto(''); setFase({ tipo: 'personalizza' }); }}>…</button>
      {onAnnulla && (
        <button className="pill pill-x" aria-label="Annullato" onClick={() => setFase({ tipo: 'conferma-x' })}>✕</button>
      )}
    </div>
  );
}
