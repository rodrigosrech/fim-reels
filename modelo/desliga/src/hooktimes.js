// ===================================================== the 3D hook's times, from the voice (hook.js reads window.HOOK_T) =====================================================
// SAVE: on "salvar" (the save icon pops over the 3D picture) · CUT: the hard cut to 2D, just after "Esse vídeo você vai salvar."
const HOOK_T = (() => { const SAVE = w_('l02', 'salvar') - .06; return { SAVE, CUT: e_('l02') + .1 }; })();
window.HOOK_T = HOOK_T;
const T_CUT = HOOK_T.CUT;
// the hook's own captions (drawn by main.js on the 2D layer over the 3D picture): a native caption on top, word captions under it
const HOOK_CAP = ['Salva esse vídeo pra quando', 'você não conseguir dormir'];
const HOOK_WORDS = [['Eu vou fazer', t_('l01')], ['um favor', w_('l01', 'um favor') - .04], ['pra sociedade,', w_('l01', 'pra sociedade') - .04], ['tá?', w_('l01', 'tá?') - .04],
  ['Nesse momento.', w_('l01', 'nesse') - .04], ['E pra mim também.', w_('l01', 'e pra mim') - .04], ['Esse vídeo', t_('l02') - .02], ['você vai salvar.', w_('l02', 'você vai') - .04, 1]];
for (let k = 0; .35 + k * .62 < T_CUT - .05; k++) sfx(.35 + k * .62, 'swipe3d', { k });       // the thumb's swipes on the 3D phone (hook.js: a swipe every 0.62 s)
sfx(HOOK_T.SAVE, 'save3d');
function scene_target(sc, fn) { sc.target = fn; }
