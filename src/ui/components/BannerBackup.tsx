import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { db } from '../../db/db';
import { getUltimoBackup } from '../../db/repo';
import { condividiFile } from '../../backup/backup';
import { useFileBackup } from '../useFileBackup';
import { backupScaduto } from '../../domain/tempo';

export default function BannerBackup() {
  const stato = useLiveQuery(async () => ({
    ultimo: await getUltimoBackup(),
    dati: (await db.clienti.count()) > 0,
  }), []);
  const [errore, setErrore] = useState('');
  const file = useFileBackup();
  if (!stato || !stato.dati || !backupScaduto(stato.ultimo, Date.now())) return null;
  return (
    <div className="glass" style={{ padding: 14, marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ fontSize: 24 }}>☁️</span>
      <div style={{ flex: 1, fontSize: 14 }}>
        È passato più di un mese dall'ultimo backup
        {errore && <div className="errore">{errore}</div>}
      </div>
      <button
        className="pill pill-on"
        disabled={!file}
        onClick={() =>
          file && condividiFile(file).catch((e: Error) => {
            if (e.name !== 'AbortError') setErrore('Backup non riuscito');
          })
        }
      >
        Fai backup
      </button>
    </div>
  );
}
