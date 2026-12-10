import { addDays, format, isSameDay, startOfDay, startOfWeek } from 'date-fns';
import { it } from 'date-fns/locale';
import { useState } from 'react';
import { annullaAppuntamento, riapriTaglio, spostaAppuntamento } from '../../db/repo';
import { formatEuro } from '../../domain/soldi';
import type { Appuntamento, Livello } from '../../domain/types';
import OrarioPicker from '../components/OrarioPicker';
import DataPicker from '../components/DataPicker';
import ChiudiTaglio from '../components/ChiudiTaglio';
import CondividiWhatsApp from '../components/CondividiWhatsApp';
import { daCompletare } from '../../domain/tempo';
import Sheet from '../components/Sheet';
import { useConferma } from '../components/Conferma';
import { useDati, useOra } from '../hooks';
import NuovoAppuntamento from './NuovoAppuntamento';

const METODO: Record<string, string> = { contanti: 'contanti', carta: 'carta', nonSpecificato: 'stimato' };

function descrizione(a: Appuntamento): string {
  if (a.stato === 'programmato') return '';
  if (a.importoCent === 0) return 'Free';
  return `${formatEuro(a.importoCent ?? 0)} · ${METODO[a.metodo ?? ''] ?? ''}`;
}

export default function Agenda({ onFesta }: { onFesta: (l: Livello, nome: string) => void }) {
  const ora = useOra();
  const { apps, clienti } = useDati();
  const [giorno, setGiorno] = useState(() => startOfDay(ora));
  const [nuovo, setNuovo] = useState<'nuovo' | 'giaFatto' | null>(null);
  const [scelto, setScelto] = useState<Appuntamento | null>(null);
  const [spostaA, setSpostaA] = useState<number | null>(null);
  const { chiedi, conferma } = useConferma();

  const lunedi = startOfWeek(giorno, { weekStartsOn: 1 });
  const settimana = Array.from({ length: 7 }, (_, i) => addDays(lunedi, i));
  const delGiorno = apps.filter((a) => isSameDay(a.inizio, giorno));
  const conAppuntamenti = (d: Date) => apps.some((a) => isSameDay(a.inizio, d));
  const nome = (id: string) => clienti.get(id)?.nome ?? '—';
  const chiudiScelto = () => { setScelto(null); setSpostaA(null); };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '0 4px 10px' }}>
        <h1 className="titolo" style={{ textTransform: 'capitalize' }}>{format(giorno, 'MMMM yyyy', { locale: it })}</h1>
        {!isSameDay(giorno, ora) && (
          <button className="pill" onClick={() => setGiorno(startOfDay(ora))}>Oggi</button>
        )}
      </div>

      <div className="glass" style={{ display: 'flex', alignItems: 'center', padding: 6, gap: 2 }}>
        <button className="pill" aria-label="Settimana precedente" style={{ padding: '8px 10px' }} onClick={() => setGiorno(addDays(giorno, -7))}>‹</button>
        {settimana.map((d) => {
          const sel = isSameDay(d, giorno);
          const oggi = isSameDay(d, ora);
          return (
            <button
              key={d.getTime()}
              onClick={() => setGiorno(d)}
              aria-pressed={sel}
              style={{
                flex: 1, padding: '6px 0', borderRadius: 14, textAlign: 'center',
                background: sel ? 'var(--viola)' : 'transparent',
                color: oggi && !sel ? 'var(--viola-chiaro)' : undefined,
              }}
            >
              <div style={{ fontSize: 10, fontWeight: 600, opacity: 0.7, textTransform: 'uppercase' }}>{format(d, 'EEEEE', { locale: it })}</div>
              <div className="numero" style={{ fontSize: 17, fontWeight: 700 }}>{format(d, 'd')}</div>
              <div style={{ height: 5, display: 'flex', justifyContent: 'center' }}>
                {conAppuntamenti(d) && <span style={{ width: 4, height: 4, borderRadius: 2, background: sel ? '#fff' : 'var(--viola-chiaro)' }} />}
              </div>
            </button>
          );
        })}
        <button className="pill" aria-label="Settimana successiva" style={{ padding: '8px 10px' }} onClick={() => setGiorno(addDays(giorno, 7))}>›</button>
      </div>

      <div style={{ display: 'flex', gap: 8, margin: '14px 0' }}>
        <button className="bottone" style={{ flex: 2 }} onClick={() => setNuovo('nuovo')}>+ Appuntamento</button>
        <button className="bottone bottone-secondario" style={{ flex: 1, fontSize: 15 }} onClick={() => setNuovo('giaFatto')}>Taglio già fatto</button>
      </div>

      <div className="sezione etichetta" style={{ textTransform: 'capitalize' }}>{format(giorno, 'EEEE d MMMM', { locale: it })}</div>
      <div className="glass lista">
        {delGiorno.length === 0 ? (
          <div className="vuoto">Nessun appuntamento</div>
        ) : (
          delGiorno.map((a) => (
            <button className="riga" key={a.id} onClick={() => setScelto(a)}>
              <span className="ora numero">{format(a.inizio, 'HH:mm')}</span>
              <span className="nome">{nome(a.clienteId)}</span>
              <span className="dx" style={{ color: a.importoCent === 0 ? 'var(--verde)' : undefined }}>
                {a.stato === 'completato' ? descrizione(a) : a.inizio <= ora ? '● da completare' : ''}
              </span>
            </button>
          ))
        )}
      </div>

      <Sheet aperto={nuovo !== null} titolo={nuovo === 'giaFatto' ? 'Taglio già fatto' : 'Nuovo appuntamento'} onChiudi={() => setNuovo(null)}>
        {nuovo && <NuovoAppuntamento key={nuovo} modo={nuovo} giorno={giorno} onChiudi={() => setNuovo(null)} onFesta={onFesta} />}
      </Sheet>

      <Sheet aperto={scelto !== null} titolo={scelto ? `${nome(scelto.clienteId)} · ${format(scelto.inizio, 'HH:mm')}` : ''} onChiudi={chiudiScelto}>
        {scelto && (
          <div style={{ display: 'grid', gap: 10 }}>
            {scelto.stato === 'completato' && (
              <>
                <div style={{ color: 'var(--testo-2)' }}>Completato: {descrizione(scelto)}</div>
                <button className="bottone bottone-secondario" onClick={async () => { await riapriTaglio(scelto.id); chiudiScelto(); }}>
                  Riapri per correggere
                </button>
              </>
            )}
            {daCompletare(scelto, ora) && (
              <ChiudiTaglio
                app={scelto}
                nomeCliente={nome(scelto.clienteId)}
                onFatto={(l) => { if (l) onFesta(l, nome(scelto.clienteId)); chiudiScelto(); }}
              />
            )}
            {scelto.stato === 'programmato' && scelto.inizio > ora && <CondividiWhatsApp inizio={spostaA ?? scelto.inizio} />}
            {scelto.stato === 'programmato' && (
              <>
                <div className="etichetta">Sposta</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <DataPicker valore={spostaA ?? scelto.inizio} onCambia={setSpostaA} />
                  <OrarioPicker
                    giorno={new Date(spostaA ?? scelto.inizio)}
                    valore={spostaA ?? scelto.inizio}
                    onCambia={setSpostaA}
                    occupati={apps.filter((a) => a.id !== scelto.id).map((a) => a.inizio)}
                  />
                </div>
                <button
                  className="bottone" disabled={spostaA === null || spostaA === scelto.inizio}
                  onClick={async () => { await spostaAppuntamento(scelto.id, spostaA!); chiudiScelto(); }}
                >
                  Sposta
                </button>
              </>
            )}
            <button
              className="bottone bottone-pericolo"
              onClick={async () => {
                if (!(await chiedi(`Eliminare l'appuntamento di ${nome(scelto.clienteId)}?`, { ok: 'Elimina' }))) return;
                await annullaAppuntamento(scelto.id);
                chiudiScelto();
              }}
            >
              Elimina
            </button>
          </div>
        )}
      </Sheet>
      {conferma}
    </>
  );
}
