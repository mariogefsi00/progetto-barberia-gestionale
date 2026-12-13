import { format } from 'date-fns';
import { completaTaglio, annullaAppuntamento } from '../../db/repo';
import type { Appuntamento, Livello } from '../../domain/types';
import ScegliImporto from './ScegliImporto';

interface Props {
  app: Appuntamento;
  nomeCliente: string;
  onFatto: (salitoA: Livello | null) => void;
  mostraData?: boolean;
}

/** Taglio passato da chiudere: vetro azzurro con "Nome · ora" e i pulsanti dell'importo su una riga. */
export default function ChiudiTaglio({ app, nomeCliente, onFatto, mostraData }: Props) {
  return (
    <div className="glass-acc" style={{ padding: '13px 13px 12px', marginBottom: 10 }}>
      <div style={{ fontSize: 16, fontWeight: 700, margin: '0 2px 11px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {nomeCliente} · <span className="numero">{format(app.inizio, mostraData ? 'd/M · HH:mm' : 'HH:mm')}</span>
      </div>
      <ScegliImporto
        onScelto={async (cent, metodo) => onFatto((await completaTaglio(app.id, cent, metodo)).salitoA)}
        onAnnulla={async () => {
          await annullaAppuntamento(app.id);
          onFatto(null);
        }}
        testoAnnulla={`Eliminare l'appuntamento di ${nomeCliente}?`}
      />
    </div>
  );
}
