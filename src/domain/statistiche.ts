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
