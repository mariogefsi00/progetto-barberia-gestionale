import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { daCompletare } from '../../domain/tempo';
import { calcolaStatistiche, confrontoPeriodo, intervalloPeriodo } from '../../domain/statistiche';
import { formatEuro } from '../../domain/soldi';
import type { Livello } from '../../domain/types';
import ChiudiTaglio from '../components/ChiudiTaglio';
import { useDati, useOra } from '../hooks';

interface Props {
  onFesta: (livello: Livello, nome: string) => void;
}

/** "▲ 12 € vs martedì scorso" */
export function testoConfronto(delta: number, ora: number): string {
  const giorno = format(ora, 'EEEE', { locale: it });
  const scorso = giorno.startsWith('domenic') ? 'scorsa' : 'scorso';
  if (delta === 0) return `= come ${giorno} ${scorso}`;
  return `${delta > 0 ? '▲' : '▼'} ${formatEuro(Math.abs(delta))} vs ${giorno} ${scorso}`;
}

export default function Oggi({ onFesta }: Props) {
  const ora = useOra();
  const { apps, clienti } = useDati();
  const oggi = calcolaStatistiche(apps, 'oggi', ora);
  const settimana = calcolaStatistiche(apps, 'settimana', ora);
  const confronto = confrontoPeriodo(apps, 'oggi', ora)!;
  const [inizioGiorno, fineGiorno] = intervalloPeriodo('oggi', ora)!;
  const daChiudere = apps.filter((a) => daCompletare(a, ora));
  const prossimi = apps.filter((a) => a.stato === 'programmato' && a.inizio > ora && a.inizio < fineGiorno);
  const nome = (id: string) => clienti.get(id)?.nome ?? '—';
  const [giornoSett, resto] = [format(ora, 'EEEE', { locale: it }), format(ora, 'MMMM', { locale: it })];

  return (
    <>
      <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--testo-2)', margin: '12px 4px 12px' }}>
        <span style={{ textTransform: 'capitalize' }}>{giornoSett}</span>{' '}
        <span className="acc numero">{format(ora, 'd')}</span> {resto}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: 10 }}>
        <div className="glass" style={{ padding: '14px 15px', gridRow: 'span 2' }}>
          <div style={{ fontSize: 13, color: 'var(--testo-2)' }}>Incasso di oggi</div>
          <div className="numero acc" style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1.4, marginTop: 2 }}>
            {formatEuro(oggi.incassoCent)}
          </div>
          <div className={`numero ${confronto.delta > 0 ? 'su' : confronto.delta < 0 ? 'giu' : ''}`} style={{ fontSize: 12, marginTop: 4, color: confronto.delta === 0 ? 'var(--testo-2)' : undefined }}>
            {testoConfronto(confronto.delta, ora)}
          </div>
        </div>
        <div className="glass" style={{ padding: '10px 13px', borderRadius: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--testo-2)' }}>Tagli</div>
          <div className="numero" style={{ fontSize: 21, fontWeight: 700 }}>{oggi.tagli}</div>
        </div>
        <div className="glass" style={{ padding: '10px 13px', borderRadius: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--testo-2)' }}>Settimana</div>
          <div className="numero" style={{ fontSize: 21, fontWeight: 700 }}>{formatEuro(settimana.incassoCent)}</div>
        </div>
      </div>

      {daChiudere.length > 0 && (
        <div style={{ marginTop: 14 }}>
          {daChiudere.map((a) => (
            <ChiudiTaglio
              key={a.id}
              app={a}
              nomeCliente={nome(a.clienteId)}
              mostraData={a.inizio < inizioGiorno}
              onFatto={(l) => l && onFesta(l, nome(a.clienteId))}
            />
          ))}
        </div>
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
