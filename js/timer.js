// Minuteur « Juste 10 minutes » : on garde l'heure de fin, il survit à l'écran éteint.
export function startTimer(nowMs, minutes = 10) {
  return { debut: nowMs, fin: nowMs + minutes * 60000 };
}
export function remaining(timer, nowMs) {
  return Math.max(0, Math.ceil((timer.fin - nowMs) / 1000));
}
