import type { Tabella } from '../db/db';
import { SUPABASE_KEY, SUPABASE_URL } from './config';
import type { RigaServer, Server } from './server';

type Fetch = typeof fetch;
const REST = `${SUPABASE_URL}/rest/v1`;

/** Supabase via REST (niente librerie in più). Ogni chiamata usa il token dell'utente collegato. */
export class ServerSupabase implements Server {
  constructor(
    private token: () => Promise<string>,
    private f: Fetch = (...a) => fetch(...a),
  ) {}

  private async chiama(percorso: string, init: RequestInit & { prefer?: string } = {}): Promise<Response> {
    const headers: Record<string, string> = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${await this.token()}`,
      'Content-Type': 'application/json',
    };
    if (init.prefer) headers.Prefer = init.prefer;
    const r = await this.f(`${REST}/${percorso}`, { method: init.method ?? 'GET', body: init.body, headers });
    if (!r.ok) {
      const j = (await r.json().catch(() => ({}))) as { code?: string; details?: string; message?: string };
      const doppio = j.code === '23505' ? /\("?nomeNorm"?\)=\((.*)\) already exists/.exec(j.details ?? '')?.[1] : undefined;
      throw Object.assign(new Error(`Supabase ${r.status}: ${j.message ?? j.details ?? ''}`), {
        status: r.status,
        ...(doppio ? { nomeNormDoppio: doppio } : {}),
      });
    }
    return r;
  }

  async scarica(tabella: Tabella, dopo: string | null): Promise<RigaServer[]> {
    const p = new URLSearchParams({ select: '*', order: 'updated_at.asc', limit: '10000' });
    if (dopo) p.set('updated_at', `gt.${dopo}`);
    return (await (await this.chiama(`${tabella}?${p}`)).json()) as RigaServer[];
  }

  async invia(tabella: Tabella, righe: Record<string, unknown>[]): Promise<void> {
    await this.chiama(tabella, {
      method: 'POST',
      body: JSON.stringify(righe),
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
  }

  async segnaCancellati(tabella: Tabella, ids: string[]): Promise<void> {
    const elenco = ids.map((id) => `"${id.replace(/"/g, '')}"`).join(',');
    await this.chiama(`${tabella}?${new URLSearchParams({ id: `in.(${elenco})` })}`, {
      method: 'PATCH',
      body: JSON.stringify({ deleted: true }),
      prefer: 'return=minimal',
    });
  }

  async clienteVivoPerNome(nomeNorm: string): Promise<RigaServer | null> {
    const p = new URLSearchParams({ select: '*', nomeNorm: `eq.${nomeNorm}`, deleted: 'eq.false', limit: '1' });
    const righe = (await (await this.chiama(`clienti?${p}`)).json()) as RigaServer[];
    return righe[0] ?? null;
  }
}
