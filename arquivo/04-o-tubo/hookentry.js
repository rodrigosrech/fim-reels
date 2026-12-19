// the 3D hook under the 2D layer: its times come from the voice (film.js sets window.HOOK_T); main.js calls H3.frame(t) until the cut
import { makeHook, HOOK } from './hook.js';
Object.assign(HOOK, window.HOOK_T);
window.H3 = makeHook(document.getElementById('stage'));
