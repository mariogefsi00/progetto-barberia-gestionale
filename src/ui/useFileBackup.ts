import { useLiveQuery } from 'dexie-react-hooks';
import { preparaFileBackup } from '../backup/backup';

/** File di backup sempre pronto e aggiornato, così la condivisione parte subito al tocco. */
export function useFileBackup(): File | undefined {
  return useLiveQuery(() => preparaFileBackup(), []);
}
