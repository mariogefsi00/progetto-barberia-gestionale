import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../../db/db';
import { clientiConStats, type ClienteConStats } from '../../db/repo';
import { LIVELLI, livelloPer, prossimoLivello } from '../../domain/livelli';
import { iniziali, normalizzaNome } from '../../domain/nomi';
import Sheet from '../components/Sheet';
import SchedaCliente from './SchedaCliente';

/** Avanzamento (0–1) dal livello attuale al prossimo. */
function avanzamento(tagli: number): number {
  const p = prossimoLivello(tagli);
  if (!p) return 1;
  const da = livelloPer(tagli)?.min ?? 0;
  return (tagli - da) / (p.livello.min - da);
}

const SEZIONI = [
  ...[...LIVELLI].reverse().map((l, i, arr) => ({
    id: l.id,
    titolo: `${l.emoji} ${l.nome} · ${i === 0 ? `${l.min}+` : `${l.min}–${arr[i - 1].min - 1}`} tagli`,
    dentro: (c: ClienteConStats) => livelloPer(c.tagli)?.id === l.id,
  })),
  { id: 'zero', titolo: 'Senza tagli', dentro: (c: ClienteConStats) => c.tagli === 0 },
];

export default function Clienti() {
  const lista = useLiveQuery(async () => {
    await db.appuntamenti.count(); // ricalcola anche quando cambiano gli appuntamenti
    return clientiConStats();
  }, []);
  const [cerca, setCerca] = useState('');
  const [aperto, setAperto] = useState<string | null>(null);
  if (!lista) return null;
  const q = normalizzaNome(cerca);
  const visibili = q ? lista.filter((c) => c.nomeNorm.includes(q)) : lista;
  const titolo = lista.find((c) => c.id === aperto)?.nome ?? '';
  const podio = !q && lista.length >= 3 && lista[2].tagli > 0 ? lista.slice(0, 3) : [];

  const Riga = ({ c }: { c: ClienteConStats }) => {
    const l = livelloPer(c.tagli);
    return (
      <button className="riga" aria-label={`${c.nome}, ${c.tagli} tagli`} onClick={() => setAperto(c.id)}>
        <span className={`avatar ${c.tagli ? '' : 'avatar-grigio'}`} style={{ width: 32, height: 32, fontSize: 12 }}>{iniziali(c.nome)}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {c.nome} {l && <span style={{ fontSize: 12 }}>{l.emoji}</span>}
          </span>
          {c.tagli > 0 && <span className="barretta" style={{ display: 'block', width: '75%', marginTop: 5 }}><i style={{ width: `${avanzamento(c.tagli) * 100}%` }} /></span>}
        </span>
        <span className="numero" style={{ fontSize: 17, fontWeight: 700 }}>{c.tagli}</span>
      </button>
    );
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: '6px 2px 12px' }}>
        <h1 className="titolo">Clienti</h1>
        <span className="numero" style={{ color: 'var(--testo-2)', fontSize: 15 }}>{lista.length}</span>
      </div>
      <input className="campo" aria-label="Cerca cliente" placeholder="Cerca" value={cerca} onChange={(e) => setCerca(e.target.value)} />

      {podio.length === 3 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr 1fr', gap: 8, alignItems: 'end', marginTop: 14 }}>
          {[podio[1], podio[0], podio[2]].map((c) => {
            const pos = podio.indexOf(c) + 1;
            const d = pos === 1 ? 54 : 44;
            return (
              <button key={c.id} className="glass" aria-label={`${pos}° ${c.nome}, ${c.tagli} tagli`} onClick={() => setAperto(c.id)}
                style={{ padding: '12px 6px 10px', borderRadius: 18, textAlign: 'center', borderColor: pos === 1 ? 'rgba(var(--acc-rgb), .55)' : undefined }}>
                <span className="avatar" style={{ width: d, height: d, margin: '0 auto', fontSize: d / 3 }}>{iniziali(c.nome)}</span>
                <span style={{ display: 'block', fontWeight: 600, fontSize: 14, marginTop: 7, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.nome}</span>
                <span className="numero" style={{ display: 'block', fontSize: 12, color: 'var(--testo-2)' }}>{c.tagli} tagli</span>
                <span className="numero" style={{ display: 'block', fontSize: 11, fontWeight: 700, marginTop: 2, color: pos === 1 ? 'var(--acc)' : 'var(--testo-3)' }}>{pos}°</span>
              </button>
            );
          })}
        </div>
      )}

      {visibili.length === 0 && <div className="glass lista" style={{ marginTop: 12 }}><div className="vuoto">{lista.length ? 'Nessun cliente trovato' : 'Ancora nessun cliente'}</div></div>}
      {SEZIONI.map((sez) => {
        const dentro = visibili.filter(sez.dentro);
        if (!dentro.length) return null;
        return (
          <div key={sez.id}>
            <div className="sezione etichetta">{sez.titolo}</div>
            <div className="glass lista">{dentro.map((c) => <Riga key={c.id} c={c} />)}</div>
          </div>
        );
      })}

      <Sheet aperto={aperto !== null} titolo={titolo} senzaTesta onChiudi={() => setAperto(null)}>
        {aperto && <SchedaCliente key={aperto} clienteId={aperto} onChiudi={() => setAperto(null)} />}
      </Sheet>
    </>
  );
}
