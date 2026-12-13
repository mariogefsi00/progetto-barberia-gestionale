import { useCallback, useEffect, useState } from 'react';
import './ui/theme.css';
import type { Livello } from './domain/types';
import Logo from './ui/components/Logo';
import TabBar, { type Tab } from './ui/components/TabBar';
import Festa from './ui/components/Festa';
import Oggi from './ui/screens/Oggi';
import Agenda from './ui/screens/Agenda';
import Incassi from './ui/screens/Incassi';
import Clienti from './ui/screens/Clienti';
import Impostazioni from './ui/screens/Impostazioni';
import NuovoAppuntamento from './ui/screens/NuovoAppuntamento';
import Sheet from './ui/components/Sheet';
import Accesso from './ui/screens/Accesso';
import { accedi, sessioneAttiva } from './sync/auth';
import { avviaSincronizzazione, controllo, useStatoSync } from './sync/controllo';
import { impostaDemo, inDemo } from './demo/modalita';
import { popolaDemo } from './demo/popola';

export default function App() {
  const demo = inDemo();
  const [dentro, setDentro] = useState(sessioneAttiva);
  const sync = useStatoSync();
  useEffect(() => {
    if (demo) popolaDemo();
    else if (dentro) avviaSincronizzazione();
  }, [dentro, demo]);

  if (!demo && (!dentro || sync.fase === 'accesso')) {
    return (
      <Accesso
        accedi={accedi}
        sincronizza={() => controllo.sincronizzaOra()}
        onEntrato={() => setDentro(true)}
        onDemo={() => {
          impostaDemo(true);
          location.reload();
        }}
      />
    );
  }
  return <AppDentro />;
}

function AppDentro() {
  const [tab, setTab] = useState<Tab>('oggi');
  const [impostazioni, setImpostazioni] = useState(false);
  const [nuovo, setNuovo] = useState(false);
  const [festa, setFesta] = useState<{ livello: Livello; nome: string } | null>(null);
  const onFesta = useCallback((livello: Livello, nome: string) => setFesta({ livello, nome }), []);
  const fineFesta = useCallback(() => setFesta(null), []);

  return (
    <div className="app">
      <Logo onImpostazioni={() => setImpostazioni(true)} />
      <main>
        {tab === 'oggi' && <Oggi onFesta={onFesta} />}
        {tab === 'agenda' && <Agenda onFesta={onFesta} />}
        {tab === 'incassi' && <Incassi />}
        {tab === 'clienti' && <Clienti />}
      </main>
      <TabBar attiva={tab} onCambia={setTab} onNuovo={() => setNuovo(true)} />
      <Sheet aperto={nuovo} titolo="Nuovo appuntamento" senzaTesta onChiudi={() => setNuovo(false)}>
        {nuovo && <NuovoAppuntamento onChiudi={() => setNuovo(false)} onFesta={onFesta} />}
      </Sheet>
      <Sheet aperto={impostazioni} titolo="Impostazioni" onChiudi={() => setImpostazioni(false)}>
        <Impostazioni />
      </Sheet>
      <Festa livello={festa?.livello ?? null} nome={festa?.nome ?? ''} onFine={fineFesta} />
    </div>
  );
}
