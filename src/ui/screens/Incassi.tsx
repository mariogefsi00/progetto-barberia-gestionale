import { format, isSameDay } from 'date-fns';
import { it } from 'date-fns/locale';
import { useState } from 'react';
import { calcolaStatistiche, incassiPerGiorno } from '../../domain/statistiche';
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
              fill={oggi ? '#e8c8ff' : d.cent === 0 ? 'rgba(255,255,255,.12)' : '#bf5af2'}>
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

  return (
    <>
      <h1 className="titolo" style={{ margin: '0 4px 12px' }}>Incassi</h1>
      <div className="glass" style={{ display: 'flex', padding: 4, borderRadius: 16 }}>
        {PERIODI.map((p) => (
          <button
            key={p.id}
            aria-pressed={periodo === p.id}
            onClick={() => setPeriodo(p.id)}
            style={{
              flex: 1, padding: '9px 0', borderRadius: 12, fontSize: 14, fontWeight: 600,
              background: periodo === p.id ? 'rgba(255,255,255,.18)' : 'transparent',
              boxShadow: periodo === p.id ? 'inset 0 1px 0 rgba(255,255,255,.3)' : 'none',
            }}
          >
            {p.nome}
          </button>
        ))}
      </div>

      <div className="glass-viola" style={{ padding: '16px 18px', marginTop: 12 }}>
        <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.85 }}>TOTALE INCASSATO</div>
        <div data-testid="totale" className="numero" style={{ fontSize: 42, fontWeight: 800, letterSpacing: -1.5 }}>
          {formatEuro(s.incassoCent)}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
        <div className="glass" style={{ flex: 1, padding: 14 }}>
          <div className="etichetta">Tagli</div>
          <div data-testid="tagli" className="numero" style={{ fontSize: 26, fontWeight: 800 }}>{s.tagli}</div>
        </div>
        <div className="glass" style={{ flex: 1, padding: 14 }}>
          <div className="etichetta">Media a taglio</div>
          <div data-testid="media" className="numero" style={{ fontSize: 26, fontWeight: 800 }}>{media}</div>
        </div>
      </div>

      <div className="glass lista" style={{ marginTop: 10 }}>
        <div className="riga"><span className="nome">💵 Contanti</span><span className="numero">{formatEuro(s.contantiCent)}</span></div>
        <div className="riga"><span className="nome">💳 Carta</span><span className="numero">{formatEuro(s.cartaCent)}</span></div>
        {s.stimatoCent > 0 && (
          <div className="riga">
            <span className="nome" style={{ color: 'var(--testo-2)' }}>📜 Stimato (storico)</span>
            <span data-testid="stimato" className="numero" style={{ color: 'var(--testo-2)' }}>{formatEuro(s.stimatoCent)}</span>
          </div>
        )}
      </div>

      {(periodo === 'settimana' || periodo === 'mese') && (
        <div className="glass" style={{ padding: 14, marginTop: 10 }}>
          <div className="etichetta" style={{ marginBottom: 10 }}>Per giorno</div>
          <Grafico dati={incassiPerGiorno(apps, periodo, ora)} ora={ora} mese={periodo === 'mese'} />
        </div>
      )}
    </>
  );
}
