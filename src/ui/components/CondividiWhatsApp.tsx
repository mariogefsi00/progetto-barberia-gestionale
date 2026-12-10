import { urlWhatsApp } from '../../domain/condividi';

const base = () => `${location.origin}${import.meta.env.BASE_URL}`;

/** Pulsante che apre WhatsApp con "Taglio capelli · data, ore …" e il link per il calendario. */
export default function CondividiWhatsApp({ inizio }: { inizio: number }) {
  return (
    <a
      className="bottone bottone-whatsapp"
      href={urlWhatsApp(inizio, base())}
      target="_blank"
      rel="noopener"
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none', color: '#fff' }}
    >
      <span aria-hidden>💬</span> Condividi su WhatsApp
    </a>
  );
}
