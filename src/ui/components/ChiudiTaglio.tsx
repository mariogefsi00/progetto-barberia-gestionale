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

export default function ChiudiTaglio({ app, nomeCliente, onFatto, mostraData }: Props) {
  return (
    <div className="glass" style={{ padding: 14, marginBottom: 10 }}>
      <div className="etichetta" style={{ color: 'var(--arancio)' }}>● Da completare</div>
      <div style={{ fontSize: 17, fontWeight: 700, margin: '4px 0 10px' }}>
        {nomeCliente} · <span className="numero">{format(app.inizio, mostraData ? 'd/M HH:mm' : 'HH:mm')}</span>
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
