import { condividiFile } from '../../src/backup/backup';
import { db } from '../../src/db/db';

test('I6: condividiFile chiama navigator.share subito, senza attese prima', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { share, canShare: () => true });
  const file = new File(['{}'], 'barber-manager-backup.json', { type: 'application/json' });
  const p = condividiFile(file);
  expect(share).toHaveBeenCalledTimes(1); // sincrono: gesto utente ancora valido su iOS
  await expect(p).resolves.toBe('condiviso');
  expect((await db.meta.get('ultimoBackup'))?.valore).toBeTypeOf('number');
});
