import { addDays, format, isSameDay, startOfWeek } from 'date-fns';
import { it } from 'date-fns/locale';
import { useState } from 'react';
import { calcolaStatistiche, confrontoPeriodo, incassiPerGiorno } from '../../domain/statistiche';
import { formatEuro } from '../../domain/soldi';
import type { Periodo } from '../../domain/types';
import { useDati, useOra } from '../hooks';

const PERIODI: { id: Periodo; nome: string }[] = [
  { id: 'oggi', nome: 'Oggi' },
  { id: 'settimana', nome: 'Settimana' },
  { id: 'mese', nome: 'Mese' },
  { id: 'sempre', nome: 'Sempre' },
];

function Grafico({ dati, ora, mese }: { dati: { giorno: number; cent: number }[]; ora: number; mese: boolean }) {
  const max = Math.max(...dati.map((d) => d.cent), 1);
  const W = 320, H = 120, gap = mese ? 3 : 10;
  const bw = (W - gap * (dati.length - 1)) / dati.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} width="100%" role="img" aria-label="Incassi per giorno">
      {dati.map((d, i) => {
        const h = d.cent === 0 ? 2 : Math.max(4, (d.cent / max) * H);
        const x = i * (bw + gap);
        const oggi = isSameDay(d.giorno, ora);
        const etichetta = mese ? (i % 5 === 0 || oggi ? format(d.giorno, 'd') : '') : format(d.giorno, 'EEEEE', { locale: it });
        return (
          <g key={d.giorno}>
            <rect x={x} y={H - h} width={bw} height={h} rx={Math.min(4, bw / 2)}
              style={{ fill: oggi ? 'var(--acc)' : d.cent === 0 ? 'rgba(255,255,255,.1)' : 'rgba(var(--acc-rgb), .38)' }}>
              <title>{`${format(d.giorno, 'd MMM', { locale: it })}: ${formatEuro(d.cent)}`}</title>
            </rect>
            {etichetta && (
              <text x={x + bw / 2} y={H + 14} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,.5)">{etichetta.toUpperCase()}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function Incassi({ ora: oraFissa }: { ora?: number }) {
  const oraLive = useOra();
  const ora = oraFissa ?? oraLive;
  const { apps, pronto } = useDati();
  const [periodo, setPeriodo] = useState<Periodo>('settimana');
  if (!pronto) return null;
  const s = calcolaStatistiche(apps, periodo, ora);
  const media = s.tagli ? formatEuro(Math.round(s.incassoCent / s.tagli)) : '—';

  const confronto = confrontoPeriodo(apps, periodo, ora);
  const rif = { oggi: `vs ${format(ora, 'EEEE', { locale: it })} scorso`, settimana: 'vs settimana scorsa', mese: 'vs mese scorso', sempre: '' }[periodo];
  const intervallo = {
    oggi: format(ora, 'EEEE d MMMM', { locale: it }),
    settimana: (() => {
      const l = startOfWeek(ora, { weekStartsOn: 1 });
      return `${format(l, 'd')} – ${format(addDays(l, 6), 'd MMMM', { locale: it })}`;
    })(),
    mese: format(ora, 'MMMM yyyy', { locale: it }),
    sempre: 'Da sempre',
  }[periodo];

  return (
    <>
      <h1 className="titolo" style={{ margin: '6px 2px 12px' }}>Incassi</h1>
      <div className="segmenti" role="group" aria-label="Periodo">
        {PERIODI.map((p) => (
          <button key={p.id} aria-pressed={periodo === p.id} onClick={() => setPeriodo(p.id)}>{p.nome}</button>
        ))}
      </div>

      <div className="glass" style={{ padding: '15px 16px', marginTop: 12 }}>
        <div style={{ fontSize: 13, color: 'var(--testo-2)', textTransform: 'capitalize' }}>{intervallo}</div>
        <div data-testid="totale" className="numero acc" style={{ fontSize: 40, fontWeight: 700, letterSpacing: -1.4 }}>
          {formatEuro(s.incassoCent)}
        </div>
        {confronto && (
          <div className={`numero ${confronto.delta > 0 ? 'su' : confronto.delta < 0 ? 'giu' : ''}`} style={{ fontSize: 12, color: confronto.delta === 0 ? 'var(--testo-2)' : undefined }}>
            {confronto.delta === 0 ? `= ${rif.replace('vs', 'come')}` : `${confronto.delta > 0 ? '▲' : '▼'} ${formatEuro(Math.abs(confronto.delta))} ${rif}`}
          </div>
        )}
        {(periodo === 'settimana' || periodo === 'mese') && (
          <div style={{ marginTop: 14 }}>
            <Grafico dati={incassiPerGiorno(apps, periodo, ora)} ora={ora} mese={periodo === 'mese'} />
          </div>
        )}
      </div>

      <div className="glass lista" style={{ marginTop: 12 }}>
        <div className="riga"><span className="nome">Tagli</span><b data-testid="tagli" className="numero">{s.tagli}</b></div>
        <div className="riga"><span className="nome">Media a taglio</span><b data-testid="media" className="numero">{media}</b></div>
        <div className="riga"><span className="nome">Contanti</span><b className="numero">{formatEuro(s.contantiCent)}</b></div>
        <div className="riga"><span className="nome">Carta</span><b className="numero">{formatEuro(s.cartaCent)}</b></div>
        {s.stimatoCent > 0 && (
          <div className="riga">
            <span className="nome" style={{ color: 'var(--testo-2)' }}>Stimato (storico)</span>
            <b data-testid="stimato" className="numero" style={{ color: 'var(--testo-2)' }}>{formatEuro(s.stimatoCent)}</b>
          </div>
        )}
      </div>
    </>
  );
}
