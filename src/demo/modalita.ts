/** Modalità demo ("Prova senza account"): database locale separato, mai collegato a Supabase. */
const CHIAVE = 'barber-modalita';

export function inDemo(): boolean {
  try {
    return localStorage.getItem(CHIAVE) === 'demo';
  } catch {
    return false;
  }
}

export function impostaDemo(attiva: boolean): void {
  try {
    if (attiva) localStorage.setItem(CHIAVE, 'demo');
    else localStorage.removeItem(CHIAVE);
  } catch {
    /* storage non disponibile */
  }
}
