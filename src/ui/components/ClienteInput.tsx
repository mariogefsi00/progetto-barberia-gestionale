import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../../db/db';
import { normalizzaNome, suggerisciClienti } from '../../domain/nomi';

export default function ClienteInput({ valore, onCambia }: { valore: string; onCambia: (v: string) => void }) {
  const clienti = useLiveQuery(() => db.clienti.toArray(), []) ?? [];
  const [aperto, setAperto] = useState(false);
  const sugg = suggerisciClienti(valore, clienti).filter((c) => c.nomeNorm !== normalizzaNome(valore));
  return (
    <div>
      <input
        className="campo"
        aria-label="Cliente"
        placeholder="Nome cliente"
        autoComplete="off"
        autoCapitalize="words"
        value={valore}
        onChange={(e) => { onCambia(e.target.value); setAperto(true); }}
      />
      {aperto && sugg.length > 0 && (
        <div className="pills" style={{ marginTop: 8 }}>
          {sugg.map((c) => (
            <button key={c.id} className="pill" onClick={() => { onCambia(c.nome); setAperto(false); }}>
              {c.nome}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
