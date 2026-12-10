import './evento.css';
import { inizioDaHash } from '../domain/condividi';
import { mostraEvento, preparaAggiungi } from './pagina';

const root = document.getElementById('evento')!;
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

function aggiorna() {
  mostraEvento(root, location.hash);
  const inizio = inizioDaHash(location.hash);
  if (inizio === null) return;
  preparaAggiungi(root, inizio, {
    esiste: async (url) => {
      try {
        return (await fetch(url, { method: 'HEAD', cache: 'no-store' })).ok;
      } catch {
        return false;
      }
    },
    iPhone,
    // una volta sola per link: se il cliente torna indietro resta la pagina con il pulsante
    apri: (url) => {
      const chiave = `aperto-${inizio}`;
      try {
        if (sessionStorage.getItem(chiave)) return;
        sessionStorage.setItem(chiave, '1');
      } catch {
        /* storage non disponibile: apre comunque */
      }
      location.href = url;
    },
  });
}

aggiorna();
window.addEventListener('hashchange', aggiorna);
