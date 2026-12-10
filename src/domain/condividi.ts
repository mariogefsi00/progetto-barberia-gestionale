import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { DURATA_MS } from './tempo';

export const TITOLO_EVENTO = 'Taglio capelli';

/** Link alla pagina pubblica dell'evento; l'orario sta dopo il # e non arriva a nessun server. */
export function linkEvento(inizio: number, base: string): string {
  return `${base}evento.html#t=${inizio}`;
}

export function inizioDaHash(hash: string): number | null {
  const m = hash.match(/^#t=(\d{1,15})$/);
  return m ? Number(m[1]) : null;
}

/** "Taglio capelli · giovedì 20 novembre, ore 17:00" */
export function testoEvento(inizio: number): string {
  return `${TITOLO_EVENTO} · ${format(inizio, "EEEE d MMMM', ore' HH:mm", { locale: it })}`;
}

/** Apre WhatsApp con il messaggio pronto: il barbiere sceglie solo il contatto. */
export function urlWhatsApp(inizio: number, base: string): string {
  const testo = `${testoEvento(inizio)}\nAggiungilo al calendario: ${linkEvento(inizio, base)}`;
  return `https://wa.me/?text=${encodeURIComponent(testo)}`;
}

const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** File calendario (.ics) con un evento di 30 minuti "Taglio capelli". */
export function icsEvento(inizio: number, ora = Date.now()): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//app//taglio//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:taglio-${inizio}@app`,
    `DTSTAMP:${utc(ora)}`,
    `DTSTART:${utc(inizio)}`,
    `DTEND:${utc(inizio + DURATA_MS)}`,
    `SUMMARY:${TITOLO_EVENTO}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function urlGoogleCalendar(inizio: number): string {
  const p = new URLSearchParams({ action: 'TEMPLATE', text: TITOLO_EVENTO, dates: `${utc(inizio)}/${utc(inizio + DURATA_MS)}` });
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** Fascia oraria per cui si pubblicano i file calendario (ora locale del barbiere). */
export const ORA_PRIMA = 6;
export const ORA_ULTIMA = 23;

/** File calendario statico pubblicato insieme all'app: Safari su iPhone lo apre direttamente nel Calendario. */
export function percorsoIcs(inizio: number): string {
  return `t/${Math.round(inizio / 60_000)}.ics`;
}

/** Tutti gli inizi a quarti d'ora (ORA_PRIMA:00 → ORA_ULTIMA:45) per `giorni` giorni da `da`. */
export function slotIcs(da: Date, giorni: number): number[] {
  const out: number[] = [];
  for (let g = 0; g < giorni; g++) {
    for (let h = ORA_PRIMA; h <= ORA_ULTIMA; h++) {
      for (const m of [0, 15, 30, 45]) out.push(new Date(da.getFullYear(), da.getMonth(), da.getDate() + g, h, m).getTime());
    }
  }
  return out;
}
