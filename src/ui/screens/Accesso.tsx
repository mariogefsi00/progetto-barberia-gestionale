import { useState } from 'react';
import Logo from '../components/Logo';

interface Props {
  accedi: (email: string, password: string) => Promise<void>;
  sincronizza: () => Promise<void>;
  onEntrato: () => void;
}

/** Accesso una volta sola: poi l'app resta collegata. */
export default function Accesso({ accedi, sincronizza, onEntrato }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fase, setFase] = useState<'modulo' | 'entro' | 'scarico'>('modulo');
  const [errore, setErrore] = useState('');

  const entra = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrore('');
    setFase('entro');
    try {
      await accedi(email, password);
    } catch (err) {
      setErrore((err as Error).message);
      setFase('modulo');
      return;
    }
    setFase('scarico');
    await sincronizza().catch(() => {}); // senza rete si entra lo stesso: si allinea dopo
    onEntrato();
  };

  return (
    <div className="app">
      <Logo />
      {fase === 'scarico' ? (
        <div className="glass" style={{ padding: 24, textAlign: 'center', marginTop: 40 }}>
          <div style={{ fontSize: 30 }}>☁️</div>
          <div style={{ fontWeight: 700, marginTop: 8 }}>Sto scaricando i tuoi dati…</div>
        </div>
      ) : (
        <form className="glass" style={{ padding: 20, display: 'grid', gap: 12, marginTop: 24 }} onSubmit={entra}>
          <div style={{ fontWeight: 700, fontSize: 20 }}>Accedi</div>
          <div style={{ color: 'var(--testo-2)', fontSize: 14 }}>Serve solo la prima volta: poi resti collegato.</div>
          <input className="campo" type="email" aria-label="Email" placeholder="Email" autoComplete="username"
            value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="campo" type="password" aria-label="Password" placeholder="Password" autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} required />
          {errore && <div className="errore">{errore}</div>}
          <button className="bottone" type="submit" disabled={fase === 'entro'}>Entra</button>
        </form>
      )}
    </div>
  );
}
