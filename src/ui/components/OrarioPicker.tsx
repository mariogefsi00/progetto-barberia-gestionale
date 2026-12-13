import { format } from 'date-fns';
import { useState } from 'react';
import { DURATA_MS } from '../../domain/tempo';

interface Props {
  /** sempre aperto, senza il campo da toccare; mostra solo le ore dalle 6 alle 23 */
  inline?: boolean;
  giorno: Date;
  valore: number;
  onCambia: (t: number) => void;
  /** inizi degli appuntamenti già presenti (vengono segnati, restano selezionabili) */
  occupati: number[];
}

const MINUTI = [0, 15, 30, 45];
const ORE = Array.from({ length: 24 }, (_, i) => i);

/** Selettore orario a quarti d'ora in stile vetro: griglia delle ore + 4 pillole dei minuti. */
export default function OrarioPicker({ giorno, valore, onCambia, occupati, inline }: Props) {
  const [aperto, setAperto] = useState(!!inline);
  const ore = inline ? ORE.slice(6) : ORE;
  const v = new Date(valore);
  const ora = v.getHours();
  const minuto = v.getMinutes() - (v.getMinutes() % 15);
  const quando = (h: number, m: number) => new Date(giorno.getFullYear(), giorno.getMonth(), giorno.getDate(), h, m).getTime();
  const occupato = (q: number) => occupati.some((o) => q < o + DURATA_MS && o < q + DURATA_MS);
  const oraOccupata = (h: number) => MINUTI.some((m) => occupati.some((o) => o === quando(h, m)));

  return (
    <div className="picker">
      {!inline && (
      <button type="button" className="picker-campo" aria-label={`Orario ${format(valore, 'HH:mm')}`} aria-expanded={aperto} onClick={() => setAperto(!aperto)}>
        <span className="picker-icona">🕒</span>
        <span className="numero">{format(valore, 'HH:mm')}</span>
      </button>
      )}
      {aperto && (
        <div className="picker-pannello glass">
          <div className="etichetta">Ora</div>
          <div className="griglia-ore">
            {ore.map((h) => (
              <button
                type="button" key={h} aria-label={`Ore ${h}`} aria-pressed={h === ora}
                className={`chip numero${h === ora ? ' chip-on' : ''}`}
                onClick={() => onCambia(quando(h, minuto))}
              >
                {String(h).padStart(2, '0')}
                {oraOccupata(h) && <span className="chip-punto" />}
              </button>
            ))}
          </div>
          <div className="etichetta" style={{ marginTop: 12 }}>Minuti</div>
          <div className="griglia-minuti">
            {MINUTI.map((m) => {
              const occ = occupato(quando(ora, m));
              return (
                <button
                  type="button" key={m} aria-label={`Minuti ${String(m).padStart(2, '0')}`} aria-pressed={m === minuto}
                  data-occupato={String(occ)}
                  className={`chip numero${m === minuto ? ' chip-on' : ''}${occ ? ' chip-occupato' : ''}`}
                  onClick={() => onCambia(quando(ora, m))}
                >
                  :{String(m).padStart(2, '0')}
                </button>
              );
            })}
          </div>
          {occupato(quando(ora, minuto)) && <div className="picker-avviso">⚠︎ C'è già un appuntamento a quest'ora</div>}
          {!inline && (
            <button type="button" className="pill pill-on" style={{ width: '100%', marginTop: 12 }} onClick={() => setAperto(false)}>Fatto</button>
          )}
        </div>
      )}
    </div>
  );
}
