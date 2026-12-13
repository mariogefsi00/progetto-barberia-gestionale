/** Su iPhone, aprendo l'app dalla Home o tornandoci, a volte l'altezza "100dvh" arriva sbagliata
 *  e restano bande nere. Misuro l'altezza vera della finestra e la ricalcolo a ogni rientro. */
export function aggiornaAltezza(): void {
  document.documentElement.style.setProperty('--altezza', `${window.innerHeight}px`);
}

export function seguiAltezzaSchermo(): void {
  aggiornaAltezza();
  window.addEventListener('resize', aggiornaAltezza);
  window.addEventListener('orientationchange', aggiornaAltezza);
  window.addEventListener('pageshow', aggiornaAltezza);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      aggiornaAltezza();
      // secondo giro: iOS a volte aggiorna le misure un attimo dopo il rientro
      setTimeout(aggiornaAltezza, 300);
    }
  });
}
