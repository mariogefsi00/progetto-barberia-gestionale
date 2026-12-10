import { addDays, startOfDay } from 'date-fns';
import type { Appuntamento } from './types';

export const PASSO_MIN = 15;
const PASSO_MS = PASSO_MIN * 60_000;
export const DURATA_MS = 30 * 60_000;

/** Il prossimo quarto d'ora >= t (secondi e ms azzerati). */
export function arrotondaQuartoSu(t: number): number {
  const d = new Date(t);
  const resto = (d.getMinutes() % PASSO_MIN) * 60_000 + d.getSeconds() * 1000 + d.getMilliseconds();
  return resto === 0 ? t : t - resto + PASSO_MS;
}

const sovrapposti = (a: number, b: number) => a < b + DURATA_MS && b < a + DURATA_MS;

/** Primo quarto d'ora da `ora` in poi la cui mezz'ora non si sovrappone agli occupati. */
export function prossimoSlotLibero(ora: number, occupati: number[]): number {
  let s = arrotondaQuartoSu(ora);
  while (occupati.some((o) => sovrapposti(s, o))) s += PASSO_MS;
  return s;
}

export function daCompletare(a: Appuntamento, ora: number): boolean {
  return a.stato === 'programmato' && a.inizio <= ora;
}

/** Tutti i quarti d'ora del giorno locale (gestisce il cambio dell'ora legale). */
export function quartiDelGiorno(giorno: Date): number[] {
  const inizio = startOfDay(giorno).getTime();
  const fine = startOfDay(addDays(giorno, 1)).getTime();
  const out: number[] = [];
  for (let t = inizio; t < fine; t += PASSO_MS) out.push(t);
  return out;
}

const GIORNI_BACKUP = 30;

/** Vero se il backup non è mai stato fatto o ha più di 30 giorni. */
export function backupScaduto(ultimo: number | null, ora: number): boolean {
  return ultimo === null || ora - ultimo > GIORNI_BACKUP * 86_400_000;
}
