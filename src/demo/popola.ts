import { db } from '../db/db';
import { datiDemo } from './dati';

/** Riempie il database demo la prima volta (o se è stato svuotato). */
export async function popolaDemo(ora = Date.now()): Promise<void> {
  if ((await db.clienti.count()) > 0) return;
  const { clienti, appuntamenti } = datiDemo(ora);
  await db.transaction('rw', db.clienti, db.appuntamenti, async () => {
    await db.clienti.bulkAdd(clienti);
    await db.appuntamenti.bulkAdd(appuntamenti);
  });
}
