// Permet de charger les modules de l'application dans Node : « three » pointe vers la copie locale.
import { registerHooks } from 'node:module';
const three = new URL('../public/vendor/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => s === 'three' ? { url: three, shortCircuit: true } : next(s, c) });
const el = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => '' : el, apply: () => el, set: () => true });
globalThis.self ??= globalThis; globalThis.window ??= globalThis;
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
globalThis.document ??= { createElement: () => el, querySelector: () => null, addEventListener() {}, documentElement: el, body: el };
globalThis.addEventListener ??= () => {};
