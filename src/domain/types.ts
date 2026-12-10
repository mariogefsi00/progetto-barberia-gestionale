export type Metodo = 'contanti' | 'carta' | 'nonSpecificato';

export interface Cliente {
  id: string;
  nome: string;
  nomeNorm: string;
  note: string;
  creatoIl: number;
}

export interface Appuntamento {
  id: string;
  clienteId: string;
  /** epoch ms, sempre su un quarto d'ora */
  inizio: number;
  stato: 'programmato' | 'completato';
  /** null se programmato; 0 = Free */
  importoCent: number | null;
  /** null se programmato o Free */
  metodo: Metodo | null;
  /** true solo per l'import storico */
  stimato: boolean;
  completatoIl: number | null;
}

export type Periodo = 'oggi' | 'settimana' | 'mese' | 'sempre';

export interface Livello {
  id: 'nuovo' | 'fedele' | 'vip' | 'leggenda';
  nome: string;
  emoji: string;
  min: number;
}

export interface Statistiche {
  tagli: number;
  incassoCent: number;
  contantiCent: number;
  cartaCent: number;
  stimatoCent: number;
}
