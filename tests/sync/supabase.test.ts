import { ServerSupabase } from '../../src/sync/supabase';

const REST = 'https://qbjqxtwbrpskkmzlcrgg.supabase.co/rest/v1';

function fetchFinto(status = 200, json: unknown = []) {
  const chiamate: { url: string; init: RequestInit }[] = [];
  const f = vi.fn(async (url: string, init: RequestInit) => {
    chiamate.push({ url, init });
    return { ok: status < 400, status, json: async () => json } as Response;
  });
  return { f: f as unknown as typeof fetch, chiamate };
}

const token = async () => 'TOKEN';

test('scarica: tutte le righe (anche cancellate) dopo il cursore, in ordine', async () => {
  const { f, chiamate } = fetchFinto(200, [{ id: 'a', updated_at: 'x', deleted: false }]);
  const s = new ServerSupabase(token, f);
  await s.scarica('appuntamenti', '2026-12-10T10:00:00+00:00');
  const u = new URL(chiamate[0].url);
  expect(u.origin + u.pathname).toBe(`${REST}/appuntamenti`);
  expect(u.searchParams.get('updated_at')).toBe('gt.2026-12-10T10:00:00+00:00');
  expect(u.searchParams.get('order')).toBe('updated_at.asc');
  expect(u.searchParams.get('deleted')).toBeNull();
  const h = chiamate[0].init.headers as Record<string, string>;
  expect(h.Authorization).toBe('Bearer TOKEN');
  expect(h.apikey).toMatch(/^sb_publishable_/);
});

test('invia: upsert per id', async () => {
  const { f, chiamate } = fetchFinto(201);
  await new ServerSupabase(token, f).invia('clienti', [{ id: 'c1', nome: 'Marco' }]);
  expect(chiamate[0].url).toBe(`${REST}/clienti`);
  expect(chiamate[0].init.method).toBe('POST');
  expect((chiamate[0].init.headers as Record<string, string>).Prefer).toContain('resolution=merge-duplicates');
  expect(JSON.parse(chiamate[0].init.body as string)).toEqual([{ id: 'c1', nome: 'Marco' }]);
});

test('invia: nome doppione riconosciuto', async () => {
  const { f } = fetchFinto(409, { code: '23505', details: 'Key ("nomeNorm")=(marco rossi) already exists.' });
  await expect(new ServerSupabase(token, f).invia('clienti', [{ id: 'c1' }])).rejects.toMatchObject({ nomeNormDoppio: 'marco rossi' });
});

test('segnaCancellati: PATCH deleted=true, mai DELETE', async () => {
  const { f, chiamate } = fetchFinto(204);
  await new ServerSupabase(token, f).segnaCancellati('appuntamenti', ['a1', 'a2']);
  expect(chiamate[0].init.method).toBe('PATCH');
  expect(new URL(chiamate[0].url).searchParams.get('id')).toBe('in.("a1","a2")');
  expect(JSON.parse(chiamate[0].init.body as string)).toEqual({ deleted: true });
});

test('errore del server: messaggio con il codice', async () => {
  const { f } = fetchFinto(500, { message: 'boom' });
  await expect(new ServerSupabase(token, f).scarica('clienti', null)).rejects.toThrow(/500/);
});
