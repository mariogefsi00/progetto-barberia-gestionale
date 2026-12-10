import type { Tabella } from '../db/db';

/** Riga come sta su Supabase: i campi dell'app più updated_at e deleted. */
export type RigaServer = Record<string, unknown> & { id: string; updated_at: string; deleted: boolean };

/** Quello che la sincronizzazione chiede al server (Supabase vero o finto nei test). */
export interface Server {
  /** Righe (anche cancellate) cambiate dopo `dopo` (updated_at), in ordine di updated_at. */
  scarica(tabella: Tabella, dopo: string | null): Promise<RigaServer[]>;
  /** Inserisce o aggiorna per id. Se un cliente vivo ha già lo stesso nomeNorm lancia un errore con `nomeNormDoppio`. */
  invia(tabella: Tabella, righe: Record<string, unknown>[]): Promise<void>;
  /** Segna deleted = true (mai cancellazione fisica). */
  segnaCancellati(tabella: Tabella, ids: string[]): Promise<void>;
  clienteVivoPerNome(nomeNorm: string): Promise<RigaServer | null>;
}
