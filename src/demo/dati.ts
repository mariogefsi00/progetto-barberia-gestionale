import { addDays, startOfDay } from 'date-fns';
import { normalizzaNome } from '../domain/nomi';
import type { Appuntamento, Cliente, Metodo } from '../domain/types';

/** Nomi inventati per la demo (nessun cliente vero). */
const NOMI = [
  'Luca Bianchi', 'Marco Rossi', 'Andrea Greco', 'Matteo Costa', 'Davide Romano', 'Simone Ricci',
  'Federico Gallo', 'Alessandro Conti', 'Lorenzo Marino', 'Gabriele Bruno', 'Riccardo Fontana', 'Tommaso Moretti',
  'Nicolò Barbieri', 'Filippo Lombardi', 'Edoardo Rinaldi', 'Pietro Caruso', 'Giacomo Ferrara', 'Samuele Galli',
  'Emanuele Leone', 'Daniele Longo', 'Stefano Gentile', 'Cristian Martini', 'Kevin Serra', 'Omar Ferri',
];

/** Generatore pseudo-casuale con seme: stessi dati a ogni apertura dello stesso giorno. */
function generatore(seme: number) {
  let s = seme >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORARI = [10, 11, 15, 16, 17, 18, 19].flatMap((h) => [0, 15, 30, 45].map((m) => [h, m]));

/** Clienti e tagli finti: circa 5 mesi di storico, qualcosa da chiudere oggi e qualche appuntamento in arrivo. */
export function datiDemo(ora: number): { clienti: Cliente[]; appuntamenti: Appuntamento[] } {
  const oggi = startOfDay(ora);
  const r = generatore(oggi.getTime() / 86_400_000);
  const clienti: Cliente[] = NOMI.map((nome, i) => ({
    id: `demo-c${i}`, nome, nomeNorm: normalizzaNome(nome), note: i === 0 ? 'sfumatura alta, n.2 ai lati' : '', creatoIl: oggi.getTime(),
  }));
  // alcuni clienti vengono molto più spesso degli altri (classifica credibile)
  const peso = NOMI.map((_, i) => 1 / (1 + i * 0.35));
  const totale = peso.reduce((a, b) => a + b, 0);
  const scegliCliente = () => {
    let x = r() * totale;
    for (let i = 0; i < peso.length; i++) if ((x -= peso[i]) <= 0) return clienti[i];
    return clienti[0];
  };
  const importo = (): [number, Metodo | null] => {
    const x = r();
    if (x < 0.08) return [0, null];
    const cent = x < 0.35 ? 1000 : x < 0.6 ? 1200 : x < 0.8 ? 1500 : x < 0.92 ? 800 : 2000;
    return [cent, r() < 0.65 ? 'contanti' : 'carta'];
  };

  const appuntamenti: Appuntamento[] = [];
  let n = 0;
  const aggiungi = (giorno: Date, h: number, m: number, stato: Appuntamento['stato']) => {
    const inizio = new Date(giorno.getFullYear(), giorno.getMonth(), giorno.getDate(), h, m).getTime();
    const c = scegliCliente();
    const [cent, metodo] = stato === 'completato' ? importo() : [null, null];
    appuntamenti.push({
      id: `demo-a${n++}`, clienteId: c.id, inizio, stato, importoCent: cent, metodo, stimato: false,
      completatoIl: stato === 'completato' ? inizio + 30 * 60_000 : null,
    });
  };

  // storico: ~150 giorni, 0–4 tagli al giorno (più il sabato), niente la domenica
  for (let g = 150; g >= 1; g--) {
    const giorno = addDays(oggi, -g);
    const dow = giorno.getDay();
    if (dow === 0) continue;
    const quanti = Math.floor(r() * (dow === 6 ? 5 : 3));
    const usati = new Set<number>();
    for (let k = 0; k < quanti; k++) {
      const i = Math.floor(r() * ORARI.length);
      if (usati.has(i)) continue;
      usati.add(i);
      aggiungi(giorno, ORARI[i][0], ORARI[i][1], 'completato');
    }
  }

  // oggi: due tagli già chiusi, uno da chiudere (un'ora fa), due in programma
  const h = new Date(ora).getHours();
  aggiungi(oggi, 9, 30, 'completato');
  aggiungi(oggi, 10, 30, 'completato');
  aggiungi(oggi, Math.max(h - 1, 8), 0, 'programmato');
  aggiungi(oggi, Math.min(h + 1, 22), 0, 'programmato');
  aggiungi(oggi, Math.min(h + 1, 22), 30, 'programmato');
  // prossimi giorni
  for (let g = 1; g <= 6; g++) {
    const giorno = addDays(oggi, g);
    if (giorno.getDay() === 0) continue;
    for (let k = 0; k < 1 + Math.floor(r() * 3); k++) {
      const [hh, mm] = ORARI[Math.floor(r() * ORARI.length)];
      aggiungi(giorno, hh, mm, 'programmato');
    }
  }
  return { clienti, appuntamenti };
}
