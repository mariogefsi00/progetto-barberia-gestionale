import type { Cliente } from './types';

export function pulisciNome(s: string): string {
  return s.trim().replace(/\s+/g, ' ');
}

export function normalizzaNome(s: string): string {
  return pulisciNome(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function suggerisciClienti(query: string, clienti: Cliente[], max = 5): Cliente[] {
  const q = normalizzaNome(query);
  if (!q) return [];
  const perNome = (a: Cliente, b: Cliente) => a.nome.localeCompare(b.nome, 'it');
  const iniziano = clienti.filter((c) => c.nomeNorm.startsWith(q)).sort(perNome);
  const contengono = clienti
    .filter((c) => !c.nomeNorm.startsWith(q) && c.nomeNorm.includes(q))
    .sort(perNome);
  return [...iniziano, ...contengono].slice(0, max);
}
