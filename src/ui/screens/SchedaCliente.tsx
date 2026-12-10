import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useRef, useState } from 'react';
import { db } from '../../db/db';
import { aggiornaNoteCliente, eliminaCliente, rinominaCliente, unisciClienti } from '../../db/repo';
import { livelloPer, prossimoLivello } from '../../domain/livelli';
import { formatEuro } from '../../domain/soldi';
import { statsCliente } from '../../domain/statistiche';
import { useConferma } from '../components/Conferma';

const METODO: Record<string, string> = { contanti: 'contanti', carta: 'carta', nonSpecificato: 'stimato' };

export default function SchedaCliente({ clienteId, onChiudi }: { clienteId: string; onChiudi: () => void }) {
  const dati = useLiveQuery(async () => {
    const [cliente, apps, altri] = await Promise.all([
      db.clienti.get(clienteId),
      db.appuntamenti.where('clienteId').equals(clienteId).toArray(),
      db.clienti.toArray(),
    ]);
    return { cliente, apps, altri: altri.filter((c) => c.id !== clienteId) };
  }, [clienteId]);
  const [nome, setNome] = useState('');
  const [note, setNote] = useState('');
  const [erroreNome, setErroreNome] = useState('');
  const [unisci, setUnisci] = useState(false);
  const { chiedi, conferma } = useConferma();

  // Il nome si salva uscendo dal campo o chiudendo la scheda (anche senza blur, es. tocco su ✕).
  const nomeDaSalvare = useRef<{ id: string; originale: string; valore: string } | null>(null);
  const salvaNome = async () => {
    const n = nomeDaSalvare.current;
    if (!n || !n.valore.trim() || n.valore === n.originale) return;
    try {
      await rinominaCliente(n.id, n.valore);
      n.originale = n.valore;
      setErroreNome('');
    } catch (e) {
      setErroreNome((e as Error).message);
    }
  };
  useEffect(() => () => { salvaNome(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const ricarica = async () => {
    const c = await db.clienti.get(clienteId);
    if (!c) return;
    setNome(c.nome);
    setNote(c.note);
    nomeDaSalvare.current = { id: c.id, originale: c.nome, valore: c.nome };
  };

  useEffect(() => {
    if (dati?.cliente) ricarica();
  }, [dati?.cliente?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!dati) return null;
  const { cliente, apps, altri } = dati;
  if (!cliente) return <div className="vuoto">Cliente non trovato</div>;

  if (unisci) {
    return (
      <div>
        <p style={{ color: 'var(--testo-2)', marginTop: 0 }}>
          Scegli il cliente da unire a <b style={{ color: '#fff' }}>{cliente.nome}</b>: i suoi tagli passano qui e lui sparisce.
        </p>
        <div className="glass lista">
          {altri.length === 0 && <div className="vuoto">Nessun altro cliente</div>}
          {[...altri].sort((a, b) => a.nome.localeCompare(b.nome, 'it')).map((c) => (
            <button
              key={c.id}
              className="riga"
              onClick={async () => {
                if (!(await chiedi(`Unire ${c.nome} in ${cliente.nome}?`, { dettaglio: `I tagli di ${c.nome} passano a ${cliente.nome}.`, ok: 'Unisci', pericolo: false }))) return;
                await unisciClienti(cliente.id, c.id);
                await ricarica();
                setUnisci(false);
              }}
            >
              <span className="nome">{c.nome}</span>
            </button>
          ))}
        </div>
        <button className="bottone bottone-secondario" style={{ marginTop: 12 }} onClick={() => setUnisci(false)}>Indietro</button>
        {conferma}
      </div>
    );
  }

  const s = statsCliente(apps);
  const l = livelloPer(s.tagli);
  const p = prossimoLivello(s.tagli);
  const storico = apps.filter((a) => a.stato === 'completato').sort((a, b) => b.inizio - a.inizio);

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="glass-viola" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ fontSize: 40 }}>{l?.emoji ?? '🙂'}</span>
        <div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{l?.nome ?? 'Nessun taglio'}</div>
          <div style={{ fontSize: 14, opacity: 0.9 }}>
            {p ? `ancora ${p.mancano} ${p.mancano === 1 ? 'taglio' : 'tagli'} per ${p.livello.emoji} ${p.livello.nome}` : 'Livello massimo 👑'}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {[
          ['Tagli', String(s.tagli)],
          ['Speso', formatEuro(s.spesoCent)],
          ['Ultima', s.ultimaVisita ? format(s.ultimaVisita, 'd MMM yy', { locale: it }) : '—'],
        ].map(([k, v]) => (
          <div key={k} className="glass" style={{ flex: 1, padding: 12 }}>
            <div className="etichetta">{k}</div>
            <div className="numero" style={{ fontSize: 18, fontWeight: 800 }}>{v}</div>
          </div>
        ))}
      </div>

      <label>
        <div className="etichetta" style={{ marginBottom: 6 }}>Nome</div>
        <input className="campo" value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            if (nomeDaSalvare.current) nomeDaSalvare.current.valore = e.target.value;
          }}
          onBlur={salvaNome} />
        {erroreNome && <div className="errore">{erroreNome}</div>}
      </label>
      <label>
        <div className="etichetta" style={{ marginBottom: 6 }}>Note</div>
        <textarea className="campo" placeholder="Es. sfumatura alta, n.2 ai lati" value={note}
          onChange={(e) => { setNote(e.target.value); aggiornaNoteCliente(cliente.id, e.target.value); }} />
      </label>

      <div>
        <div className="etichetta" style={{ marginBottom: 6 }}>Storico</div>
        <div className="glass lista">
          {storico.length === 0 && <div className="vuoto">Nessun taglio</div>}
          {storico.map((a) => (
            <div className="riga" key={a.id}>
              <span className="nome" style={{ fontWeight: 500 }}>{format(a.inizio, 'd MMM yyyy · HH:mm', { locale: it })}</span>
              <span className="dx" style={{ color: a.importoCent === 0 ? 'var(--verde)' : undefined }}>
                {a.importoCent === 0 ? 'Free' : `${formatEuro(a.importoCent ?? 0)} · ${METODO[a.metodo ?? '']}`}
              </span>
            </div>
          ))}
        </div>
      </div>

      <button className="bottone bottone-secondario" onClick={() => setUnisci(true)}>Unisci con…</button>
      <button
        className="bottone bottone-pericolo"
        onClick={async () => {
          const ok = await chiedi(`Eliminare ${cliente.nome}?`, {
            dettaglio: s.tagli
              ? `Spariscono anche i suoi ${s.tagli} ${s.tagli === 1 ? 'taglio' : 'tagli'} (${formatEuro(s.spesoCent)}) dagli incassi.`
              : 'Non ha tagli registrati.',
            ok: 'Elimina',
          });
          if (!ok) return;
          nomeDaSalvare.current = null;
          await eliminaCliente(cliente.id);
          onChiudi();
        }}
      >
        Elimina cliente
      </button>
      {conferma}
    </div>
  );
}
