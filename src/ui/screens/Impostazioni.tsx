import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { getUltimoBackup } from '../../db/repo';
import { condividiFile, importaBackup } from '../../backup/backup';
import { useFileBackup } from '../useFileBackup';
import { useConferma } from '../components/Conferma';
import { controllo, useStatoSync } from '../../sync/controllo';
import { esci } from '../../sync/auth';
import { db } from '../../db/db';
import { impostaDemo, inDemo } from '../../demo/modalita';

export default function Impostazioni() {
  const ultimo = useLiveQuery(() => getUltimoBackup(), []);
  const [msg, setMsg] = useState<{ testo: string; errore?: boolean } | null>(null);
  const file = useFileBackup();
  const { chiedi, conferma } = useConferma();
  const sync = useStatoSync();

  const disconnetti = async () => {
    const dettaglio = sync.inAttesa
      ? `Attenzione: ${sync.inAttesa} modifiche non sono ancora arrivate su Supabase e andranno perse.`
      : 'I dati restano su Supabase: rientrando li ritrovi.';
    if (!(await chiedi('Uscire da questo telefono?', { dettaglio, ok: 'Esci' }))) return;
    esci();
    await db.transaction('rw', db.clienti, db.appuntamenti, db.coda, db.meta, async () => {
      await Promise.all([db.clienti.clear(), db.appuntamenti.clear(), db.coda.clear()]);
      await db.meta.bulkDelete(['sincronizzato', 'cursore:clienti', 'cursore:appuntamenti']);
    });
    location.reload();
  };

  const statoTesto = {
    ferma: 'In attesa…',
    sincronizzo: 'Sto sincronizzando…',
    ok: `✓ Tutto salvato su Supabase${sync.ultima ? ` · ${format(sync.ultima, 'HH:mm')}` : ''}`,
    offline: `Senza rete: ${sync.inAttesa} modifiche in attesa, partono da sole appena torna la connessione`,
    accesso: 'Serve un nuovo accesso',
  }[sync.fase];

  const backup = () => {
    if (!file) return;
    condividiFile(file)
      .then((esito) => setMsg({ testo: esito === 'condiviso' ? 'Backup pronto ✓' : 'File scaricato ✓' }))
      .catch((e: Error) => {
        if (e.name !== 'AbortError') setMsg({ testo: 'Backup non riuscito', errore: true });
      });
  };

  const ripristina = async (file: File | undefined) => {
    if (!file) return;
    if (!(await chiedi('Ripristinare dal backup?', { dettaglio: 'Clienti e tagli del file vengono rimessi e salvati su Supabase. Quello che non è nel file resta com’è.', ok: 'Ripristina' }))) return;
    try {
      const r = await importaBackup(await file.text());
      setMsg({ testo: `Ripristinati ${r.clienti} clienti e ${r.appuntamenti} appuntamenti ✓` });
    } catch (e) {
      setMsg({ testo: (e as Error).message, errore: true });
    }
  };

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {inDemo() ? (
        <div className="glass" style={{ padding: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 17 }}>Modalità demo</div>
          <div style={{ color: 'var(--testo-2)', fontSize: 14, margin: '4px 0 12px' }}>
            Stai provando l'app con dati di esempio, salvati solo su questo dispositivo.
          </div>
          <button
            className="bottone bottone-secondario"
            onClick={async () => {
              impostaDemo(false);
              await db.delete();
              location.reload();
            }}
          >
            Esci dalla demo
          </button>
        </div>
      ) : (
        <>
      <div className="glass" style={{ padding: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 17 }}>🔄 Supabase</div>
        <div style={{ color: sync.fase === 'offline' ? 'var(--arancio)' : 'var(--testo-2)', fontSize: 14, margin: '4px 0 12px' }}>
          {statoTesto}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="bottone bottone-secondario" onClick={() => controllo.sincronizzaOra()}>Sincronizza ora</button>
          <button className="bottone bottone-pericolo" onClick={disconnetti}>Esci</button>
        </div>
      </div>
        </>
      )}

      <div className="glass" style={{ padding: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 17 }}>☁️ Backup</div>
        <div style={{ color: 'var(--testo-2)', fontSize: 14, margin: '4px 0 12px' }}>
          Scegli Google Drive dal menu Condividi.
          <br />
          Ultimo backup: {ultimo === undefined ? '…' : ultimo === null ? 'mai' : format(ultimo, 'd MMM yyyy', { locale: it })}
        </div>
        <button className="bottone" disabled={!file} onClick={backup}>Fai backup</button>
      </div>

      <div className="glass" style={{ padding: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 17 }}>Ripristina</div>
        <div style={{ color: 'var(--testo-2)', fontSize: 14, margin: '4px 0 12px' }}>
          Carica un file di backup: sostituisce tutti i dati attuali.
        </div>
        <label className="bottone bottone-secondario" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          Ripristina da file
          <input
            type="file"
            accept="application/json,.json"
            aria-label="Ripristina da file"
            style={{ display: 'none' }}
            onChange={(e) => { ripristina(e.target.files?.[0]); e.target.value = ''; }}
          />
        </label>
      </div>

      {conferma}
      {msg && <div className={msg.errore ? 'errore' : ''} style={{ textAlign: 'center' }}>{msg.testo}</div>}

      <div style={{ textAlign: 'center', color: 'var(--testo-3)', fontSize: 12 }}>
        Goffi Barbershop · v{__APP_VERSION__}
        <br />I dati restano solo su questo telefono.
      </div>
    </div>
  );
}
