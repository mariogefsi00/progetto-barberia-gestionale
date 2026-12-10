import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../../db/db';
import { clientiConStats } from '../../db/repo';
import { livelloPer } from '../../domain/livelli';
import { normalizzaNome } from '../../domain/nomi';
import Sheet from '../components/Sheet';
import SchedaCliente from './SchedaCliente';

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

  return (
    <>
      <h1 className="titolo" style={{ margin: '0 4px 12px' }}>
        Clienti <span style={{ color: 'var(--testo-3)', fontWeight: 600, fontSize: 20 }}>{lista.length}</span>
      </h1>
      <input className="campo" aria-label="Cerca cliente" placeholder="Cerca" value={cerca} onChange={(e) => setCerca(e.target.value)} />
      <div className="glass lista" style={{ marginTop: 12 }}>
        {visibili.length === 0 && <div className="vuoto">{lista.length ? 'Nessun cliente trovato' : 'Ancora nessun cliente'}</div>}
        {visibili.map((c, i) => {
          const l = livelloPer(c.tagli);
          return (
            <button className="riga" key={c.id} aria-label={`${c.nome}, ${c.tagli} tagli`} onClick={() => setAperto(c.id)}>
              <span style={{ width: 22, color: 'var(--testo-3)', fontSize: 13 }} className="numero">{q ? '' : i + 1}</span>
              <span style={{ width: 26, fontSize: 20, textAlign: 'center' }}>{l?.emoji ?? ''}</span>
              <span className="nome">{c.nome}</span>
              <span className="numero" style={{ fontSize: 20, fontWeight: 800 }}>{c.tagli}</span>
            </button>
          );
        })}
      </div>
      <Sheet aperto={aperto !== null} titolo={titolo} onChiudi={() => setAperto(null)}>
        {aperto && <SchedaCliente key={aperto} clienteId={aperto} onChiudi={() => setAperto(null)} />}
      </Sheet>
    </>
  );
}
