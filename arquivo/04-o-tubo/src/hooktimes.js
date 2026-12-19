// ===================================================== the 3D hook's times, from the voice (hook.js reads window.HOOK_T) =====================================================
// FIRE: on "atira" · the bullet enters the coil · EXIT: on "ela volta" · GRAZE: just after the line ends · CUT: the hard cut to 2D
const HOOK_T = (() => {
  const FIRE = w_('l01', 'atira') + .05, EXIT = w_('l01', 'ela volta'), GRAZE = e_('l01') + .25;
  return { FIRE, ENTER: FIRE + .2, EXIT, GRAZE, CUT: GRAZE + .27 };
})();
window.HOOK_T = HOOK_T;
const T_CUT = HOOK_T.CUT;
// the hook's own captions (drawn by main.js on the 2D layer over the 3D picture): a native caption on top, word captions under it
const HOOK_CAP = ['O que acontece se você', 'atirar dentro de um', 'tubo redondo?'];
const HOOK_WORDS = [['Quando você atira', t_('l01')], ['uma bala dentro', w_('l01', 'uma bala') - .04], ['de um tubo redondo,', w_('l01', 'de um tubo') - .04], ['ela volta.', w_('l01', 'ela volta') - .04, 1]];
sfx(HOOK_T.FIRE, 'fire3d'); sfx(HOOK_T.ENTER, 'whirl', { d: HOOK_T.EXIT - HOOK_T.ENTER }); sfx(HOOK_T.EXIT, 'exit3d', { d: HOOK_T.GRAZE - HOOK_T.EXIT }); sfx(HOOK_T.GRAZE, 'graze');
function scene_target(sc, fn) { sc.target = fn; }
