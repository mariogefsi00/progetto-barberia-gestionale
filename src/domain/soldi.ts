const MAX_CENT = 100_000;

/** "7,50" / "7.5" / "7€" → centesimi. null se non valido, <= 0 o > 1000 €. */
export function parseImporto(s: string): number | null {
  const m = s.trim().replace(/\s*€$/, '').match(/^(\d{1,4})(?:[.,](\d{1,2}))?$/);
  if (!m) return null;
  const cent = Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0') || 0);
  return cent > 0 && cent <= MAX_CENT ? cent : null;
}

export function formatEuro(cent: number): string {
  const euro = Math.trunc(cent / 100);
  const resto = Math.abs(cent % 100);
  return resto === 0 ? `${euro} €` : `${euro},${String(resto).padStart(2, '0')} €`;
}
