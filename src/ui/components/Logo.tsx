export default function Logo({ onImpostazioni }: { onImpostazioni?: () => void }) {
  return (
    <header className="logo">
      <div className="logo-testo">
        GOFFI
        <span className="logo-sotto">BARBERSHOP</span>
      </div>
      <button className="palo" aria-label="Impostazioni" onClick={onImpostazioni} />
    </header>
  );
}
