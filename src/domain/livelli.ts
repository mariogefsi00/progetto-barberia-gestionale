import type { Livello } from './types';

export const LIVELLI: Livello[] = [
  { id: 'nuovo', nome: 'Nuovo', emoji: '✂️', min: 1 },
  { id: 'fedele', nome: 'Fedele', emoji: '💈', min: 10 },
  { id: 'vip', nome: 'VIP', emoji: '💎', min: 50 },
  { id: 'leggenda', nome: 'Leggenda', emoji: '👑', min: 100 },
];

export function livelloPer(tagli: number): Livello | null {
  let trovato: Livello | null = null;
  for (const l of LIVELLI) if (tagli >= l.min) trovato = l;
  return trovato;
}

export function prossimoLivello(tagli: number): { livello: Livello; mancano: number } | null {
  const l = LIVELLI.find((x) => x.min > tagli);
  return l ? { livello: l, mancano: l.min - tagli } : null;
}

export function salitoDiLivello(prima: number, dopo: number): Livello | null {
  const a = livelloPer(prima);
  const b = livelloPer(dopo);
  return b && b.id !== a?.id && dopo > prima ? b : null;
}
