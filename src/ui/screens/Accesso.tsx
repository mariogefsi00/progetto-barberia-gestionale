import { useState } from 'react';

interface Props {
  accedi: (email: string, password: string) => Promise<void>;
  sincronizza: () => Promise<void>;
  onEntrato: () => void;
  /** "Prova senza account": apre la demo con dati finti */
  onDemo?: () => void;
}

/** Accesso una volta sola: poi l'app resta collegata. */
export default function Accesso({ accedi, sincronizza, onEntrato, onDemo }: Props) {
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
    <div className="app" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 64px)' }}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
        <div className="logo-testo" style={{ fontSize: 30 }}>
          BARBER
          <span className="logo-sotto" style={{ fontSize: 12 }}>MANAGER</span>
        </div>
        <span className="palo" style={{ height: 34, width: 10 }} />
      </div>
      {fase === 'scarico' ? (
        <div className="glass" style={{ padding: 24, textAlign: 'center', marginTop: 40 }}>
          <div style={{ fontSize: 30 }}>☁️</div>
          <div style={{ fontWeight: 700, marginTop: 8 }}>Sto scaricando i tuoi dati…</div>
        </div>
      ) : (
        <>
          <form className="glass" style={{ padding: 18, display: 'grid', gap: 10, marginTop: 40 }} onSubmit={entra}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 21 }}>Accedi</div>
              <div style={{ color: 'var(--testo-2)', fontSize: 14, marginTop: 2 }}>Serve solo la prima volta.</div>
            </div>
            <input className="campo" type="email" aria-label="Email" placeholder="Email" autoComplete="username"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="campo" type="password" aria-label="Password" placeholder="Password" autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)} required />
            {errore && <div className="errore">{errore}</div>}
            <button className="bottone" type="submit" disabled={fase === 'entro'} style={{ marginTop: 4 }}>Entra</button>
          </form>
          {onDemo && (
            <div style={{ textAlign: 'center', marginTop: 22 }}>
              <button className="acc" style={{ fontSize: 16, fontWeight: 600 }} onClick={onDemo}>Prova senza account</button>
              <div style={{ fontSize: 12, color: 'var(--testo-3)', marginTop: 4 }}>Dati di esempio · funziona offline</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
