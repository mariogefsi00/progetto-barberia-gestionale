import { icsEvento, inizioDaHash, linkEvento, testoEvento, urlGoogleCalendar, urlWhatsApp } from '../../src/domain/condividi';

const t = new Date(2026, 10, 20, 17, 0).getTime(); // venerdì 20 novembre 2026, 17:00

test('linkEvento mette l\'istante dopo il #', () => {
  expect(linkEvento(t, 'https://x.github.io/app/')).toBe(`https://x.github.io/app/evento.html#t=${t}`);
});

test('inizioDaHash legge l\'istante e rifiuta valori strani', () => {
  expect(inizioDaHash(`#t=${t}`)).toBe(t);
  expect(inizioDaHash('#t=abc')).toBeNull();
  expect(inizioDaHash('')).toBeNull();
  expect(inizioDaHash('#t=-5')).toBeNull();
});

test('testoEvento: solo Taglio capelli, data e ora', () => {
  expect(testoEvento(t)).toBe('Taglio capelli · venerdì 20 novembre, ore 17:00');
});

test('urlWhatsApp apre WhatsApp con il messaggio e il link', () => {
  const u = new URL(urlWhatsApp(t, 'https://x.github.io/app/'));
  expect(u.origin + u.pathname).toBe('https://wa.me/');
  const testo = u.searchParams.get('text')!;
  expect(testo).toContain('Taglio capelli · venerdì 20 novembre, ore 17:00');
  expect(testo).toContain(`Aggiungilo al calendario: https://x.github.io/app/evento.html#t=${t}`);
});

test('icsEvento: evento di 30 minuti "Taglio capelli" in UTC con righe CRLF', () => {
  const ics = icsEvento(t, 1_000);
  const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  expect(ics).toContain(`DTSTART:${utc(t)}`);
  expect(ics).toContain(`DTEND:${utc(t + 30 * 60_000)}`);
  expect(ics).toContain('SUMMARY:Taglio capelli');
  expect(ics).toContain('END:VEVENT\r\nEND:VCALENDAR');
  expect(ics).not.toMatch(/[^\r]\n/);
});

test('urlGoogleCalendar con titolo e orario', () => {
  const u = new URL(urlGoogleCalendar(t));
  expect(u.searchParams.get('action')).toBe('TEMPLATE');
  expect(u.searchParams.get('text')).toBe('Taglio capelli');
  expect(u.searchParams.get('dates')).toMatch(/^\d{8}T\d{6}Z\/\d{8}T\d{6}Z$/);
});

import { percorsoIcs, slotIcs, ORA_PRIMA, ORA_ULTIMA } from '../../src/domain/condividi';

test('percorsoIcs: un file per istante, indipendente dal fuso del cliente', () => {
  expect(percorsoIcs(t)).toBe(`t/${t / 60_000}.ics`);
});

test('slotIcs: quarti d\'ora dalle 6:00 alle 23:45 nei giorni richiesti', () => {
  const da = new Date(2026, 10, 20);
  const slot = slotIcs(da, 2);
  expect(slot).toHaveLength(2 * (ORA_ULTIMA - ORA_PRIMA + 1) * 4);
  expect(slot[0]).toBe(new Date(2026, 10, 20, ORA_PRIMA, 0).getTime());
  expect(slot.at(-1)).toBe(new Date(2026, 10, 21, ORA_ULTIMA, 45).getTime());
  expect(slot).toContain(t);
});
