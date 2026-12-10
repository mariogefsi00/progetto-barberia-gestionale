import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { daCompletare } from '../../domain/tempo';
import { calcolaStatistiche, intervalloPeriodo } from '../../domain/statistiche';
import { formatEuro } from '../../domain/soldi';
import type { Livello } from '../../domain/types';
import ChiudiTaglio from '../components/ChiudiTaglio';
import { useDati, useOra } from '../hooks';
import type { ReactNode } from 'react';

interface Props {
  onFesta: (livello: Livello, nome: string) => void;
  banner?: ReactNode;
}

export default function Oggi({ onFesta, banner }: Props) {
  const ora = useOra();
  const { apps, clienti } = useDati();
  const stats = calcolaStatistiche(apps, 'oggi', ora);
  const [, fineGiorno] = intervalloPeriodo('oggi', ora)!;
  const [inizioGiorno] = intervalloPeriodo('oggi', ora)!;
  const daChiudere = apps.filter((a) => daCompletare(a, ora));
  const prossimi = apps.filter((a) => a.stato === 'programmato' && a.inizio > ora && a.inizio < fineGiorno);
  const nome = (id: string) => clienti.get(id)?.nome ?? '—';

  return (
    <>
      <div className="glass-viola" style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, opacity: 0.85 }}>
          <span>OGGI · {format(ora, 'EEEE d MMMM', { locale: it })}</span>
          <span className="numero">{stats.tagli} {stats.tagli === 1 ? 'taglio' : 'tagli'}</span>
        </div>
        <div className="numero" style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1.5, marginTop: 2 }}>
          {formatEuro(stats.incassoCent)}
        </div>
      </div>

      {banner}

      {daChiudere.length > 0 && (
        <>
          <div className="sezione etichetta">Da completare · {daChiudere.length}</div>
          {daChiudere.map((a) => (
            <ChiudiTaglio
              key={a.id}
              app={a}
              nomeCliente={nome(a.clienteId)}
              mostraData={a.inizio < inizioGiorno}
              onFatto={(l) => l && onFesta(l, nome(a.clienteId))}
            />
          ))}
        </>
      )}

      <div className="sezione etichetta">Prossimi oggi</div>
      <div className="glass lista">
        {prossimi.length === 0 ? (
          <div className="vuoto">Nessun altro appuntamento oggi</div>
        ) : (
          prossimi.map((a) => (
            <div className="riga" key={a.id}>
              <span className="ora numero">{format(a.inizio, 'HH:mm')}</span>
              <span className="nome">{nome(a.clienteId)}</span>
            </div>
          ))
        )}
      </div>
    </>
  );
}
