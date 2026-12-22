// ===================================================== the 3D hook's times, from the voice (hook.js reads window.HOOK_T) =====================================================
// FIRE on "atirar" · HIT the bullet meets the mat (on "cama") · DEEP the deepest point (on "achar") · LAUNCH the mat snaps back (on "voltar") ·
// CUT the bullet reaches the lens as "você" ("Mas o que precisa voltar é você.") ends: the line is said clean over the near silence and the
// swell, then the explosive hit and the hard cut to 2D
const HOOK_T = (() => { const FIRE = w_('l01', 'atirar') + .05; return { FIRE, HIT: FIRE + .42, DEEP: w_('l01', 'achar'), LAUNCH: w_('l01', 'voltar') - .04, CUT: e_('l02') - .07 }; })();
window.HOOK_T = HOOK_T;
const T_CUT = HOOK_T.CUT;
// the hook's own captions (drawn by main.js on the 2D layer over the 3D picture): a native caption on top, word captions under it
const HOOK_CAP = ['O QUE ACONTECE SE VOCÊ', 'ATIRAR NUMA CAMA', 'ELÁSTICA INDESTRUTÍVEL?'];
const HOOK_WORDS = [['Se você', t_('l01')], ['atirar', w_('l01', 'atirar') - .04], ['numa cama elástica', w_('l01', 'cama') - .12], ['indestrutível,', w_('l01', 'indestrutível') - .04],
  ['você pode achar', w_('l01', 'você', 1) - .04], ['que a bala', w_('l01', 'que a bala') - .04], ['vai voltar.', w_('l01', 'vai voltar') - .04, 1],
  ['Mas o que', t_('l02') - .02], ['precisa voltar é', w_('l02', 'precisa') - .04], ['você.', w_('l02', 'você') - .02, 1]];
sfx(HOOK_T.FIRE, 'shot3d'); sfx(HOOK_T.HIT, 'thud3d'); sfx(HOOK_T.HIT + .05, 'stretch3d', { d: HOOK_T.DEEP - HOOK_T.HIT }); sfx(HOOK_T.LAUNCH, 'snap3d');
sfx(HOOK_T.LAUNCH + .12, 'fly3d', { d: T_CUT - HOOK_T.LAUNCH - .12 });
function scene_target(sc, fn) { sc.target = fn; }
