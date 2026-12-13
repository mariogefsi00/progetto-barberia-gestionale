import { addDays, addMonths, startOfDay, startOfMonth, startOfWeek } from 'date-fns';
import type { Appuntamento, Periodo, Statistiche } from './types';

export function intervalloPeriodo(p: Periodo, ora: number): [number, number] | null {
  const d = new Date(ora);
  switch (p) {
    case 'oggi':
      return [startOfDay(d).getTime(), startOfDay(addDays(d, 1)).getTime()];
    case 'settimana': {
      const s = startOfWeek(d, { weekStartsOn: 1 });
      return [s.getTime(), startOfDay(addDays(s, 7)).getTime()];
    }
    case 'mese': {
      const s = startOfMonth(d);
      return [s.getTime(), addMonths(s, 1).getTime()];
    }
    case 'sempre':
      return null;
  }
}

const completati = (apps: Appuntamento[]) => apps.filter((a) => a.stato === 'completato');

export function calcolaStatistiche(apps: Appuntamento[], p: Periodo, ora: number): Statistiche {
  const r = intervalloPeriodo(p, ora);
  const s: Statistiche = { tagli: 0, incassoCent: 0, contantiCent: 0, cartaCent: 0, stimatoCent: 0 };
  for (const a of completati(apps)) {
    if (r && (a.inizio < r[0] || a.inizio >= r[1])) continue;
    const c = a.importoCent ?? 0;
    s.tagli++;
    s.incassoCent += c;
    if (a.metodo === 'contanti') s.contantiCent += c;
    else if (a.metodo === 'carta') s.cartaCent += c;
    else if (a.metodo === 'nonSpecificato') s.stimatoCent += c;
  }
  return s;
}

export function incassiPerGiorno(
  apps: Appuntamento[],
  p: 'settimana' | 'mese',
  ora: number,
): { giorno: number; cent: number }[] {
  const [inizio, fine] = intervalloPeriodo(p, ora)!;
  const giorni: { giorno: number; cent: number }[] = [];
  for (let g = new Date(inizio); g.getTime() < fine; g = addDays(g, 1)) {
    giorni.push({ giorno: startOfDay(g).getTime(), cent: 0 });
  }
  for (const a of completati(apps)) {
    if (a.inizio < inizio || a.inizio >= fine) continue;
    const g = startOfDay(a.inizio).getTime();
    const slot = giorni.find((x) => x.giorno === g);
    if (slot) slot.cent += a.importoCent ?? 0;
  }
  return giorni;
}

export function statsCliente(apps: Appuntamento[]): { tagli: number; spesoCent: number; ultimaVisita: number | null } {
  const fatti = completati(apps);
  return {
    tagli: fatti.length,
    spesoCent: fatti.reduce((t, a) => t + (a.importoCent ?? 0), 0),
    ultimaVisita: fatti.length ? Math.max(...fatti.map((a) => a.inizio)) : null,
  };
}

/** Stesso tipo di periodo, subito prima: per "oggi" lo stesso giorno della settimana scorsa. */
function intervalloPrecedente(p: Periodo, ora: number): [number, number] | null {
  const d = new Date(ora);
  switch (p) {
    case 'oggi': {
      const g = addDays(d, -7);
      return [startOfDay(g).getTime(), startOfDay(addDays(g, 1)).getTime()];
    }
    case 'settimana': {
      const s = startOfWeek(addDays(d, -7), { weekStartsOn: 1 });
      return [s.getTime(), startOfDay(addDays(s, 7)).getTime()];
    }
    case 'mese': {
      const s = startOfMonth(addMonths(d, -1));
      return [s.getTime(), addMonths(s, 1).getTime()];
    }
    case 'sempre':
      return null;
  }
}

function incassoTra(apps: Appuntamento[], [da, a]: [number, number]): number {
  return completati(apps).reduce((t, x) => (x.inizio >= da && x.inizio < a ? t + (x.importoCent ?? 0) : t), 0);
}

/** Incasso del periodo e del periodo precedente (per il "▲ 12 € vs martedì scorso"). */
export function confrontoPeriodo(
  apps: Appuntamento[], p: Periodo, ora: number,
): { adesso: number; prima: number; delta: number } | null {
  const ora_ = intervalloPeriodo(p, ora);
  const prima_ = intervalloPrecedente(p, ora);
  if (!ora_ || !prima_) return null;
  const adesso = incassoTra(apps, ora_);
  const prima = incassoTra(apps, prima_);
  return { adesso, prima, delta: adesso - prima };
}
