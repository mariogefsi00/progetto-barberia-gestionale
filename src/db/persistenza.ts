/** Chiede al browser di non cancellare i dati (riduce il rischio su iOS). */
export async function richiediPersistenza(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
