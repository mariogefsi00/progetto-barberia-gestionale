import { addDays, addMonths, format, isSameDay, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { it } from 'date-fns/locale';
import { useState } from 'react';

interface Props {
  /** sempre aperto, senza il campo da toccare (pannello Nuovo appuntamento) */
  inline?: boolean;
  valore: number;
  /** nuovo istante: giorno scelto con la stessa ora del valore precedente */
  onCambia: (t: number) => void;
}

const GIORNI = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

/** Calendario mensile in stile vetro. */
export default function DataPicker({ valore, onCambia, inline }: Props) {
  const [aperto, setAperto] = useState(!!inline);
  const [mese, setMese] = useState(() => startOfMonth(valore));
  const v = new Date(valore);
  const inizio = startOfWeek(mese, { weekStartsOn: 1 });
  const celle = Array.from({ length: 42 }, (_, i) => addDays(inizio, i));
  const settimane = celle[35].getMonth() === mese.getMonth() ? 6 : 5;
  const oggi = new Date();

  const scegli = (d: Date) => {
    onCambia(new Date(d.getFullYear(), d.getMonth(), d.getDate(), v.getHours(), v.getMinutes()).getTime());
    if (!inline) setAperto(false);
  };

  return (
    <div className="picker">
      {!inline && (
      <button
        type="button" className="picker-campo" aria-label={`Giorno ${format(valore, 'd MMMM', { locale: it })}`} aria-expanded={aperto}
        onClick={() => { setMese(startOfMonth(valore)); setAperto(!aperto); }}
      >
        <span className="picker-icona">📅</span>
        <span style={{ textTransform: 'capitalize' }}>{format(valore, 'EEE d MMM', { locale: it })}</span>
      </button>
      )}
      {aperto && (
        <div className="picker-pannello glass">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <button type="button" className="chip" aria-label="Mese precedente" onClick={() => setMese(addMonths(mese, -1))}>‹</button>
            <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{format(mese, 'MMMM yyyy', { locale: it })}</span>
            <button type="button" className="chip" aria-label="Mese successivo" onClick={() => setMese(addMonths(mese, 1))}>›</button>
          </div>
          <div className="griglia-mese">
            {GIORNI.map((g, i) => <span key={i} className="etichetta" style={{ textAlign: 'center' }}>{g}</span>)}
            {celle.slice(0, settimane * 7).map((d) => {
              const sel = isSameDay(d, v);
              return (
                <button
                  type="button" key={d.getTime()}
                  aria-label={format(d, 'd MMMM yyyy', { locale: it })} aria-pressed={sel}
                  className={`chip numero${sel ? ' chip-on' : ''}${isSameDay(d, oggi) && !sel ? ' chip-oggi' : ''}`}
                  style={{ opacity: isSameMonth(d, mese) ? 1 : 0.3 }}
                  onClick={() => scegli(d)}
                >
                  {format(d, 'd')}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
