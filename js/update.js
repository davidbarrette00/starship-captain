// Keeps an installed copy current. A home screen app is often resumed from memory without ever
// loading its page again, so it also has to look for updates each time it is brought back.
const sw = (() => { try { return navigator.serviceWorker; } catch { return undefined; } })();

// canSwitch: whether the page may reload right now. before: runs just ahead of the reload.
export function keepCurrent(canSwitch, before) {
  if (!sw) return () => {};
  let reg = null, ready = false, last = Date.now();
  const go = () => { if (ready && canSwitch()) { ready = false; before(); location.reload(); } };
  if (sw.controller) sw.addEventListener('controllerchange', () => { ready = true; go(); });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; }).catch(() => {});
  const back = () => {
    if (document.visibilityState !== 'visible') return;
    go();
    if (Date.now() - last > 5000) { last = Date.now(); reg?.update().catch(() => {}); }
  };
  document.addEventListener('visibilitychange', back); addEventListener('pageshow', back); addEventListener('online', back);
  return go;
}
