import { startOfDay } from 'date-fns';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import { db } from '../../db/db';
import { aggiungiAppuntamento, aggiungiTaglioGiaFatto } from '../../db/repo';
import { arrotondaQuartoSu, prossimoSlotLibero } from '../../domain/tempo';
import type { Livello } from '../../domain/types';
import ClienteInput from '../components/ClienteInput';
import OrarioPicker from '../components/OrarioPicker';
import DataPicker from '../components/DataPicker';
import ScegliImporto from '../components/ScegliImporto';
import CondividiWhatsApp from '../components/CondividiWhatsApp';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

interface Props {
  /** scheda iniziale: Da fare (nuovo) o Già fatto */
  modo?: 'nuovo' | 'giaFatto';
  onChiudi: () => void;
  onFesta?: (l: Livello, nome: string) => void;
  /** giorno proposto (default: oggi) */
  giorno?: Date;
  ora?: number;
}

const QUARTO = 15 * 60_000;

function orarioDefault(modo: Props['modo'], ora: number, giorno: Date, occupati: number[]): number {
  const oggi = startOfDay(ora).getTime() === startOfDay(giorno).getTime();
  if (modo === 'giaFatto') {
    const su = arrotondaQuartoSu(ora);
    return oggi ? (su > ora ? su - QUARTO : su) : startOfDay(giorno).getTime() + 17 * 3_600_000;
  }
  const base = oggi ? ora : startOfDay(giorno).getTime() + 17 * 3_600_000;
  return prossimoSlotLibero(base, occupati);
}

export default function NuovoAppuntamento({ modo: modoIniziale = 'nuovo', onChiudi, onFesta, giorno, ora = Date.now() }: Props) {
  const [modo, setModo] = useState(modoIniziale);
  const g0 = giorno ?? new Date(ora);
  const [nome, setNome] = useState('');
  const [inizio, setInizio] = useState<number | null>(null);
  const occupatiGiorno = useLiveQuery(
    () => db.appuntamenti.where('inizio').between(startOfDay(inizio ?? g0).getTime(), startOfDay(inizio ?? g0).getTime() + 86_400_000).toArray(),
    [inizio === null ? startOfDay(g0).getTime() : startOfDay(inizio).getTime()],
  );
  const occupati = (occupatiGiorno ?? []).map((a) => a.inizio);
  const valore = inizio ?? orarioDefault(modo, ora, g0, occupati);
  const nomeOk = nome.trim().length > 0;

  const inCorso = useRef(false);
  const [occupato, setOccupato] = useState(false);
  const [salvato, setSalvato] = useState<{ nome: string; inizio: number } | null>(null);
  const salvaNuovo = async () => {
    if (inCorso.current) return;
    inCorso.current = true;
    setOccupato(true);
    try {
      await aggiungiAppuntamento(nome, valore);
      setSalvato({ nome: nome.trim(), inizio: valore });
    } finally {
      inCorso.current = false;
      setOccupato(false);
    }
  };

  if (salvato) {
    return (
      <div style={{ display: 'grid', gap: 12, textAlign: 'center' }}>
        <div style={{ fontSize: 34 }}>✓</div>
        <div style={{ fontWeight: 700, fontSize: 18 }}>Appuntamento salvato</div>
        <div style={{ color: 'var(--testo-2)' }}>
          {salvato.nome} · {format(salvato.inizio, "EEEE d MMMM', ore' HH:mm", { locale: it })}
        </div>
        <CondividiWhatsApp inizio={salvato.inizio} />
        <button className="bottone bottone-secondario" aria-label="Non condividere" onClick={onChiudi}>✕ No, grazie</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="sheet-azioni">
        <button className="pill" onClick={onChiudi}>Annulla</button>
        {modo === 'nuovo' && (
          <button className="pill pill-on" disabled={!nomeOk || occupato} style={{ opacity: nomeOk ? 1 : 0.45 }} onClick={salvaNuovo}>
            Aggiungi
          </button>
        )}
      </div>
      <h2 className="titolo" style={{ fontSize: 26 }}>{modo === 'nuovo' ? 'Nuovo appuntamento' : 'Taglio già fatto'}</h2>
      <div className="segmenti" role="group" aria-label="Tipo">
        <button aria-pressed={modo === 'nuovo'} onClick={() => { setModo('nuovo'); setInizio(null); }}>Da fare</button>
        <button aria-pressed={modo === 'giaFatto'} onClick={() => { setModo('giaFatto'); setInizio(null); }}>Già fatto</button>
      </div>
      <ClienteInput valore={nome} onCambia={setNome} />
      <DataPicker inline valore={valore} onCambia={setInizio} />
      <OrarioPicker inline giorno={new Date(valore)} valore={valore} onCambia={setInizio} occupati={occupati} />
      <div className="numero" style={{ textAlign: 'center', fontSize: 13, color: 'var(--testo-2)' }}>
        <span style={{ textTransform: 'capitalize' }}>{format(valore, 'EEEE d MMMM', { locale: it })}</span>
        {' · '}{format(valore, 'HH:mm')}–{format(valore + 30 * 60_000, 'HH:mm')}
      </div>
      {modo === 'giaFatto' && (
        <div style={{ opacity: nomeOk ? 1 : 0.4, pointerEvents: nomeOk ? 'auto' : 'none' }}>
          <div className="etichetta" style={{ margin: '4px 6px 8px' }}>Quanto ha pagato?</div>
          <ScegliImporto
            onScelto={async (cent, metodo) => {
              const { salitoA } = await aggiungiTaglioGiaFatto(nome, valore, cent, metodo);
              if (salitoA) onFesta?.(salitoA, nome.trim());
              onChiudi();
            }}
          />
        </div>
      )}
    </div>
  );
}
