/** Testata: "BARBER / MANAGER" a sinistra, palo da barbiere (impostazioni e backup) da solo a destra. */
export default function Logo({ onImpostazioni }: { onImpostazioni?: () => void }) {
  return (
    <header className="logo">
      <div className="logo-testo">
        BARBER
        <span className="logo-sotto">MANAGER</span>
      </div>
      {onImpostazioni && (
        <button className="palo-tasto glass" aria-label="Impostazioni" onClick={onImpostazioni}>
          <span className="palo" />
        </button>
      )}
    </header>
  );
}
