// ===== l15 · "Por isso a gente criou o fim: um aplicativo que tira os Reels, os Shorts e o 'Para você' do Instagram, do YouTube, do TikTok e do Facebook."
const T_FIM = w_('l15', 'fim') - .1, T_CHIPS = [w_('l15', 'reels'), w_('l15', 'shorts'), w_('l15', 'para você')].map(x => x - .1);
const T_APPS = [w_('l15', 'instagram'), w_('l15', 'youtube'), w_('l15', 'tiktok'), w_('l15', 'facebook')].map(x => x - .12);
const CHIPS = ['Reels', 'Shorts', 'Para você'], APPS = ['Instagram', 'YouTube', 'TikTok', 'Facebook'], SIGLA = ['Ig', 'Yt', 'Tt', 'Fb'];
scene('tabs', t_('l15') - LEAD, (t, sc) => {
  // "…a gente criou": the wordmark (official, brand/wordmark-offwhite.svg) is written in, left to right, by a pen; on "fim" it bumps and its period lands
  const wr = eio(seg(t, sc.t0 + .15, T_FIM)), WW = 400, WK = WW / 832, WX = 540, WY = 330;
  const bump = 1 + .08 * Math.sin(Math.PI * seg(t, T_FIM, T_FIM + .35));
  g.save(); g.translate(WX, WY); g.scale(bump, bump); g.translate(-WX, -WY);
  wordmark(WX, WY, WW, { rev: wr, dotK: pop(t, T_FIM, 13, .5) });
  g.restore();
  if (wr > 0 && wr < 1) { const px = WX - 416 * WK + (-3 + 744 * wr) * WK, py = WY + 40 + 40 * Math.sin(t * 30);
    g.save(); g.translate(px, py); g.rotate(.5); pen(9); g.fillStyle = C.paper; rr(-18, -230, 36, 200, 10); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-18, -30); g.lineTo(0, 0); g.lineTo(18, -30); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  // what it removes: three chips, each struck through as it is named
  const CW = [230, 260, 330], cx0 = 540 - (CW[0] + CW[1] + CW[2] + 40) / 2;
  let cx = cx0;
  CHIPS.forEach((s, i) => {
    const a = pop(t, T_CHIPS[i], 15, .45), x = cx + CW[i] / 2; cx += CW[i] + 20;
    if (a <= .01) return;
    g.save(); g.translate(x, 640); g.scale(a, a); pen(5, C.grafite); rr(-CW[i] / 2, -46, CW[i], 92, 46); g.stroke(); g.restore();
    text(s.toUpperCase(), x, 653, { size: 34, w: 600, align: 'center', track: 2.7, col: C.perda, a: clamp(a), id: s });
    const st = eo(seg(t, T_CHIPS[i] + .3, T_CHIPS[i] + .55)); if (st > 0) { g.save(); pen(7, C.perda); line(x - CW[i] / 2 - 10, 640, x - CW[i] / 2 - 10 + (CW[i] + 20) * st, 640); g.restore(); }
  });
  // where: four apps, as the design system's seals (the initials in Newsreader italic, never the networks' logos); each one's short-video tab pops off
  APPS.forEach((s, i) => {
    const x = 180 + i * 240, y = 1000, a = pop(t, T_APPS[i], 15, .45); if (a <= .01) return;
    g.save(); g.translate(x, y); g.scale(a, a); seal(0, 0, 170, SIGLA[i]); g.restore();
    const off = seg(t, T_APPS[i] + .3, T_APPS[i] + .9), bx = x + 70 + 120 * off, by = y - 70 - 200 * off + 700 * off * off;
    g.save(); g.globalAlpha = 1 - seg(off, .6, 1); g.translate(bx, by); g.rotate(off * 4); pen(6); glow(.8); g.fillStyle = C.paper; rr(-26, -38, 52, 76, 12); g.fill(); g.stroke(); play(2, 0, 30); g.stroke(); g.restore();
    hud(t, s.toUpperCase(), x, y + 140, { size: 26, w: 600, track: 2.1, col: C.mute, align: 'center', pass: true, id: s }, T_APPS[i] + .05, 1e9, 6);
  });
}, null);
sfx(T_FIM, 'fimpop'); T_CHIPS.forEach((tt, i) => { sfx(tt, 'pop', { small: 1, k: i }); sfx(tt + .3, 'strike', { d: .25 }); }); T_APPS.forEach((tt, i) => { sfx(tt, 'pop', { k: i }); sfx(tt + .3, 'pluck', { k: i }); });

// ===== l16 · "O Direct, os amigos e quem você segue continuam lá. Só sai o feed infinito." — the app's screen
const T_CK1 = w_('l16', 'direct') - .05, T_CK2 = w_('l16', 'amigos') - .05, T_CK3 = w_('l16', 'segue') - .1, T_PULL = w_('l16', 'sai') - .05;
scene('app', t_('l16') - LEAD, (t, sc) => {
  const PX = 540, PY = 760, PW = 600, PH = 1040, x0 = PX - PW / 2, y0 = PY - PH / 2;
  const ap = pop(t, t_('l16') - .05, 13, .55);
  g.save(); g.translate(PX, PY); g.scale(ap, ap); g.translate(-PX, -PY);
  phone(PX, PY, PW, PH, { lit: 1, lw: 16 });
  pen(9); glow(.7);
  circle(x0 + 90, y0 + 112, 20); g.stroke(); g.beginPath(); g.arc(x0 + 90, y0 + 168, 36, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  const DX = x0 + PW - 92, DY = y0 + 128;
  g.beginPath(); g.moveTo(DX - 40, DY - 6); g.lineTo(DX + 38, DY - 36); g.lineTo(DX + 8, DY + 40); g.lineTo(DX - 2, DY + 6); g.closePath(); g.stroke(); line(DX - 2, DY + 6, DX + 38, DY - 36);
  for (let k = 0; k < 4; k++) { const cx = x0 + 110 + k * 128; circle(cx, y0 + 252, 20); g.stroke(); g.beginPath(); g.arc(cx, y0 + 310, 36, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }     // friends
  noGlow();
  const pull = ei(seg(t, T_PULL, T_PULL + .7));
  g.save(); rr(x0 + 20, y0 + 350, PW - 40, PH - 380, 30); g.clip();
  const off = (t - sc.t0) * 300;
  for (let i = -1; i < 5; i++) { const y = y0 + 520 + i * 260 - off % 260 + pull * 900; card(PX, y, 480, 220, ((i + Math.floor(off / 260)) % 4 + 4) % 4, 1 - ss(seg(t, T_PULL + .15, T_PULL + .45)), 8); }
  g.restore();
  const fa = ss(seg(t, T_PULL + .42, T_PULL + .72)); if (fa > 0) symbol(PX, PY + 200, 330, { a: fa, dotK: pop(t, T_PULL + .62, 15, .5) });   // the feed is gone: the symbol, alone
  g.restore();
  for (const [tt, x, y] of [[T_CK1, DX + 60, DY - 70], [T_CK2, PX, y0 + 370], [T_CK3, x0 + 90 - 10, y0 + 40]]) {
    const a = pop(t, tt, 15, .45); if (a <= .01) continue;
    g.save(); g.translate(x, y); g.scale(a, a); pen(8, C.ganho); g.fillStyle = C.paper; circle(0, 0, 38); g.fill(); g.stroke(); pen(9, C.ganho); check(0, 2, 30); g.restore();
  }
});
[T_CK1, T_CK2, T_CK3].forEach((tt, i) => sfx(tt, 'check', { k: i })); sfx(T_PULL, 'drop', { d: .7 }); sfx(T_PULL + .62, 'period');

// ===== l17 · "Comenta FIM aqui embaixo que a gente te manda o link da fila de espera no Direct."
const T_COM = t_('l17') - .05, T_TYPE = T_COM + .35, T_SEND = w_('l17', 'que a gente') - .05, T_DM = T_SEND + .18;
scene('cta', t_('l17') - LEAD, (t, sc) => {
  const p = P_(sc, t);
  hero(900, 1385, 270, p, { lwk: 1.35 });
  title(t, ['Comenta'], 96, 405, T_COM, 1e9, { size: 120 });
  const ba = eo(seg(t, T_COM + .1, T_COM + .4));
  if (ba > 0) {
    g.save(); g.globalAlpha = ba; g.fillStyle = C.superficie; rr(96, 480, 888, 140, 70); g.fill(); pen(7, C.mute); circle(176, 550, 40); g.stroke();
    const send = ss(seg(t, T_SEND - .15, T_SEND + .1)); pen(8, C.grafite); if (send > .5 || (t > T_TYPE + .3 && t < T_SEND + .1)) { g.fillStyle = C.offwhite; circle(904, 550, 44); g.fill(); g.strokeStyle = C.preto; } else { circle(904, 550, 44); g.stroke(); }
    g.beginPath(); g.moveTo(884, 550); g.lineTo(926, 550); g.moveTo(908, 532); g.lineTo(926, 550); g.lineTo(908, 568); g.stroke();
    g.restore();
    const n = clamp(Math.floor((t - T_TYPE) / .13) + 1, 0, 3), sent = t > T_SEND + .1;
    if (!sent && n > 0) text('FIM'.slice(0, n), 246, 577, { size: 72, w: 600, track: 1, pass: true });
    if (!sent && Math.floor(t * 2.5) % 2 === 0) { g.save(); pen(5); line(246 + measure('FIM'.slice(0, n), 72, 600, 1) + 8, 518, 246 + measure('FIM'.slice(0, n), 72, 600, 1) + 8, 588); g.restore(); }
    const ca = eo(seg(t, T_SEND + .1, T_SEND + .45));
    if (ca > 0) { g.save(); g.globalAlpha = ca; pen(6, C.mute); circle(150, 700 - 20 * (1 - ca), 30); g.stroke(); g.restore(); text('FIM', 206, 725 - 20 * (1 - ca), { size: 72, w: 600, track: 1, a: ca, id: 'FIM' });
      const h = pop(t, T_SEND + .5, 15, .45); if (h > .01) { g.save(); g.translate(930, 700); g.scale(h, h); pen(6); heart(0, 0, 30); g.stroke(); g.restore(); } }
  }
  const dm = eio(seg(t, T_DM, T_DM + .45));
  if (dm > 0) {
    const px = lerp(1200, 860, dm), py = lerp(1300, 900, dm) - 120 * Math.sin(Math.PI * dm);
    if (dm < 1) { g.save(); g.translate(px, py); g.rotate(-.5); pen(8); glow(1); g.beginPath(); g.moveTo(-40, -6); g.lineTo(38, -36); g.lineTo(8, 40); g.lineTo(-2, 6); g.closePath(); g.stroke(); g.restore(); }
    const ba2 = ss(seg(t, T_DM + .35, T_DM + .6));
    if (ba2 > 0) {
      g.save(); g.globalAlpha = ba2; g.fillStyle = C.superficie; rr(250, 880, 734, 190, 48); g.fill();
      pen(7); rr(300, 950, 70, 40, 20); g.stroke(); rr(346, 950, 70, 40, 20); g.stroke(); g.restore();
      label(t, 'Direct', 280, 852, T_DM + .35, 1e9, { align: 'left', size: 28, col: C.mute });
      hud(t, 'fila de espera', 450, 990, { size: 50, w: 500, track: -.5, align: 'left' }, T_DM + .2, 1e9, 6);
      { const aa = eo(seg(t, T_DM + .2, T_DM + .58)); if (aa > 0) { const ax = 450 + measure('fila de espera', 50, 500, -.5) + 34, ay = 972 + 18 * (1 - aa); g.save(); g.globalAlpha = aa; pen(5); line(ax - 12, ay + 12, ax + 12, ay - 12); line(ax - 6, ay - 12, ax + 12, ay - 12); line(ax + 12, ay - 12, ax + 12, ay + 6); g.restore(); } }   // ↗ drawn: the glyph is not in the fonts' latin set
    }
  }
}, t => {
  const p = setP(idle(40, t), { pf: 0, ra: 2.6, rb: .1, la: -.4, lb: .3, head: -.15 });          // points up at the comment
  if (t > T_DM) setP(p, { ra: .6, rb: -.3, head: -.05 });
  return p;
});
sfx(T_COM + .1, 'pop'); [0, 1, 2].forEach(i => sfx(T_TYPE + i * .13, 'key', { i })); sfx(T_SEND, 'send'); sfx(T_SEND + .5, 'like'); sfx(T_DM, 'plane', { d: .45 }); sfx(T_DM + .45, 'arrive');

