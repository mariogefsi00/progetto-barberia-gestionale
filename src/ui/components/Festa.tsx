import { useEffect } from 'react';
import type { Livello } from '../../domain/types';

export default function Festa({ livello, nome, onFine }: { livello: Livello | null; nome: string; onFine: () => void }) {
  useEffect(() => {
    if (!livello) return;
    const t = setTimeout(onFine, 3000);
    return () => clearTimeout(t);
  }, [livello, onFine]);
  if (!livello) return null;
  return (
    <div className="festa glass-viola" role="status">
      {nome} è diventato {livello.emoji} {livello.nome}!
    </div>
  );
}
