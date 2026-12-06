// Node >= 25 ships its own Web Storage API. Without `--localstorage-file` it exposes an
// undefined `localStorage` that hides the one provided by jsdom, so tests restore jsdom's.
const dom = (globalThis as { jsdom?: { window: Window } }).jsdom;

if (dom && !globalThis.localStorage) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: dom.window.localStorage,
    configurable: true,
  });
}
