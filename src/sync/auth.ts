import { SUPABASE_KEY, SUPABASE_URL } from './config';

/** La sessione non c'è più o non è più valida: serve un nuovo accesso. */
export class NonAutenticato extends Error {
  constructor() {
    super('Accesso richiesto');
  }
}

interface Sessione {
  access_token: string;
  refresh_token: string;
  expires_at: number; // secondi
}

const CHIAVE = 'goffi-sessione';
type Fetch = typeof fetch;
type Adesso = () => number;

function leggi(): Sessione | null {
  try {
    const s = localStorage.getItem(CHIAVE);
    return s ? (JSON.parse(s) as Sessione) : null;
  } catch {
    return null;
  }
}

function salva(s: Sessione | null) {
  try {
    if (s) localStorage.setItem(CHIAVE, JSON.stringify(s));
    else localStorage.removeItem(CHIAVE);
  } catch {
    /* storage non disponibile */
  }
}

async function chiediToken(tipo: 'password' | 'refresh_token', corpo: object, f: Fetch, adesso: Adesso): Promise<Sessione> {
  let r: Response;
  try {
    r = await f(`${SUPABASE_URL}/auth/v1/token?grant_type=${tipo}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
  } catch {
    throw new Error('Nessuna connessione: riprova quando c'è rete');
  }
  const j = (await r.json().catch(() => ({}))) as Partial<Sessione> & { expires_in?: number; error_code?: string };
  if (!r.ok || !j.access_token || !j.refresh_token) {
    if (tipo !== 'password') throw new NonAutenticato();
    if (j.error_code === 'email_not_confirmed') {
      throw new Error('Utente non confermato: su Supabase cancellalo e ricrealo spuntando "Auto Confirm User"');
    }
    throw new Error('Email o password sbagliate');
  }
  const s: Sessione = {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: j.expires_at ?? Math.floor(adesso() / 1000) + (j.expires_in ?? 3600),
  };
  salva(s);
  return s;
}

export function sessioneAttiva(): boolean {
  return leggi() !== null;
}

/** Accesso con email e password: si fa una volta sola, poi la sessione si rinnova da sola. */
export async function accedi(email: string, password: string, f: Fetch = fetch, adesso: Adesso = Date.now): Promise<void> {
  await chiediToken('password', { email: email.trim(), password }, f, adesso);
}

let rinnovo: Promise<Sessione> | null = null;

/** Token valido per le chiamate a Supabase; se sta per scadere lo rinnova. */
export async function tokenValido(f: Fetch = fetch, adesso: Adesso = Date.now): Promise<string> {
  const s = leggi();
  if (!s) throw new NonAutenticato();
  if (s.expires_at - 60 > adesso() / 1000) return s.access_token;
  rinnovo ??= chiediToken('refresh_token', { refresh_token: s.refresh_token }, f, adesso)
    .catch((e) => {
      if (e instanceof NonAutenticato) salva(null);
      throw e;
    })
    .finally(() => (rinnovo = null));
  return (await rinnovo).access_token;
}

export function esci(): void {
  salva(null);
}
