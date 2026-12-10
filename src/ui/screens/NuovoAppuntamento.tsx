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
  modo: 'nuovo' | 'giaFatto';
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

export default function NuovoAppuntamento({ modo, onChiudi, onFesta, giorno, ora = Date.now() }: Props) {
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
      <ClienteInput valore={nome} onCambia={setNome} />
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <DataPicker valore={valore} onCambia={setInizio} />
        <OrarioPicker giorno={new Date(valore)} valore={valore} onCambia={setInizio} occupati={occupati} />
      </div>
      {modo === 'nuovo' ? (
        <button className="bottone" disabled={!nomeOk || occupato} onClick={salvaNuovo}>Salva</button>
      ) : (
        <div style={{ opacity: nomeOk ? 1 : 0.4, pointerEvents: nomeOk ? 'auto' : 'none' }}>
          <div className="etichetta" style={{ marginBottom: 8 }}>Quanto ha pagato?</div>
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
