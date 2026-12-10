import { accedi, esci, sessioneAttiva, tokenValido, NonAutenticato } from '../../src/sync/auth';

const URL_BASE = 'https://qbjqxtwbrpskkmzlcrgg.supabase.co';
type Chiamata = { url: string; body: any; headers: Record<string, string> };

function fetchFinto(risposte: ((c: Chiamata) => { status: number; json: unknown })[]) {
  const chiamate: Chiamata[] = [];
  const f = vi.fn(async (url: string, init: RequestInit) => {
    const c = { url, body: init.body ? JSON.parse(init.body as string) : null, headers: init.headers as Record<string, string> };
    chiamate.push(c);
    const r = risposte.shift()!(c);
    return { ok: r.status < 400, status: r.status, json: async () => r.json } as Response;
  });
  return { f: f as unknown as typeof fetch, chiamate };
}

beforeEach(() => localStorage.clear());

test('accedi con email e password salva la sessione', async () => {
  const ora = 1_000_000;
  const { f, chiamate } = fetchFinto([() => ({ status: 200, json: { access_token: 'A1', refresh_token: 'R1', expires_at: ora + 3600 } })]);
  await accedi('io@example.com', 'segreta', f, () => ora * 1000);
  expect(chiamate[0].url).toBe(`${URL_BASE}/auth/v1/token?grant_type=password`);
  expect(chiamate[0].body).toEqual({ email: 'io@example.com', password: 'segreta' });
  expect(chiamate[0].headers.apikey).toMatch(/^sb_publishable_/);
  expect(sessioneAttiva()).toBe(true);
  expect(JSON.stringify(localStorage)).not.toContain('segreta');
});

test('credenziali sbagliate: errore chiaro e nessuna sessione', async () => {
  const { f } = fetchFinto([() => ({ status: 400, json: { error_description: 'Invalid login credentials' } })]);
  await expect(accedi('io@example.com', 'no', f)).rejects.toThrow('Email o password sbagliate');
  expect(sessioneAttiva()).toBe(false);
});

test('token scaduto: si rinnova da solo con il refresh token', async () => {
  const ora = 2_000_000;
  const { f, chiamate } = fetchFinto([
    () => ({ status: 200, json: { access_token: 'A1', refresh_token: 'R1', expires_at: ora + 10 } }),
    () => ({ status: 200, json: { access_token: 'A2', refresh_token: 'R2', expires_at: ora + 3600 } }),
  ]);
  await accedi('io@example.com', 'x', f, () => ora * 1000);
  expect(await tokenValido(f, () => ora * 1000)).toBe('A2'); // scade entro 60 s → rinnova
  expect(chiamate[1].url).toBe(`${URL_BASE}/auth/v1/token?grant_type=refresh_token`);
  expect(chiamate[1].body).toEqual({ refresh_token: 'R1' });
  expect(await tokenValido(f, () => ora * 1000)).toBe('A2'); // ora valido, nessuna chiamata in più
  expect(chiamate).toHaveLength(2);
});

test('refresh rifiutato: sessione chiusa e richiesta di nuovo accesso', async () => {
  const ora = 3_000_000;
  const { f } = fetchFinto([
    () => ({ status: 200, json: { access_token: 'A1', refresh_token: 'R1', expires_at: ora - 1 } }),
    () => ({ status: 400, json: { error: 'invalid_grant' } }),
  ]);
  await accedi('io@example.com', 'x', f, () => ora * 1000);
  await expect(tokenValido(f, () => ora * 1000)).rejects.toBeInstanceOf(NonAutenticato);
  expect(sessioneAttiva()).toBe(false);
});

test('esci cancella la sessione', async () => {
  const { f } = fetchFinto([() => ({ status: 200, json: { access_token: 'A', refresh_token: 'R', expires_at: 9e9 } })]);
  await accedi('a@b.c', 'x', f);
  esci();
  expect(sessioneAttiva()).toBe(false);
});

test('utente non confermato: messaggio che dice cosa fare', async () => {
  const { f } = fetchFinto([() => ({ status: 400, json: { error_code: 'email_not_confirmed', msg: 'Email not confirmed' } })]);
  await expect(accedi('io@example.com', 'x', f)).rejects.toThrow(/non confermato/);
});

test('senza rete: messaggio chiaro', async () => {
  const f = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
  await expect(accedi('io@example.com', 'x', f)).rejects.toThrow(/connessione/);
});
