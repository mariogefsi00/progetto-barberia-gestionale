import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { icsEvento, inizioDaHash, percorsoIcs, TITOLO_EVENTO, urlGoogleCalendar } from '../domain/condividi';
import { DURATA_MS } from '../domain/tempo';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe: string, testo?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = classe;
  if (testo) e.textContent = testo;
  return e;
}

/** Pagina pubblica per il cliente: solo "Taglio capelli", data e orario, e i pulsanti per il calendario. */
export function mostraEvento(root: HTMLElement, hash: string): void {
  root.replaceChildren();
  const inizio = inizioDaHash(hash);
  const card = el('main', 'card');
  root.append(card);

  if (inizio === null) {
    card.append(el('h1', 'titolo', 'Link non valido'), el('p', 'nota', 'Chiedi di rimandarti il link.'));
    return;
  }

  card.append(
    el('div', 'icona', '✂️'),
    el('h1', 'titolo', TITOLO_EVENTO),
    el('p', 'data', format(inizio, 'EEEE d MMMM yyyy', { locale: it })),
    el('p', 'ora', `${format(inizio, 'HH:mm')} – ${format(inizio + DURATA_MS, 'HH:mm')}`),
  );

  // File calendario pubblicato a un indirizzo vero: Safari su iPhone lo apre nel Calendario senza scaricarlo.
  const aggiungi = el('a', 'bottone aggiungi', 'Aggiungi al calendario');
  aggiungi.setAttribute('href', percorsoIcs(inizio));

  const google = el('a', 'bottone secondario', 'Google Calendar');
  google.href = urlGoogleCalendar(inizio);
  google.target = '_blank';
  google.rel = 'noopener';

  card.append(
    aggiungi,
    google,
    el('p', 'nota', 'Se non si apre, apri questo link in Safari o Chrome.'),
  );
}

interface Ambiente {
  /** il file calendario per questo orario è pubblicato? */
  esiste: (url: string) => Promise<boolean>;
  iPhone: boolean;
  apri: (url: string) => void;
}

/** Su iPhone apre subito il Calendario; se l'orario non ha un file pubblicato, ripiega sul file creato nella pagina. */
export async function preparaAggiungi(root: HTMLElement, inizio: number, amb: Ambiente): Promise<void> {
  const a = root.querySelector<HTMLAnchorElement>('a.aggiungi');
  if (!a) return;
  const url = percorsoIcs(inizio);
  if (await amb.esiste(url)) {
    if (amb.iPhone) amb.apri(url);
    return;
  }
  a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsEvento(inizio));
  a.download = 'taglio-capelli.ics';
}
