/* Ring Rivals — motor do jogo (v3.1).
 *
 * Todos os lutadores são sprites pintados. Tyson e Holyfield usam os frames originais; os seis
 * novos são variações de paleta desses frames (scripts/ring_rivals/gerar_variantes.py), no
 * esquema dos jogos de luta estilo Mugen. Em cima dos frames entram deformação por faixas
 * (inclinação do tronco, giro dos ombros, cabeça que chicoteia), sombra projetada, luz de
 * recorte e rastro do golpe calculado pela posição real da luva em cada frame.
 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const SP = window.RR_SPRITES;
  const BASE = 'assets/ring-rivals/';
  const W = 1280, H = 720, GROUND = 647, XMIN = 112, XMAX = 1168, MINGAP = 138;
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, easeIn = t => t * t * t, easeOut = t => 1 - Math.pow(1 - t, 3);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================== ELENCO =========================== */
  const ROSTER = [
    { id: 'tyson', kind: 'sprite', name: 'MIKE TYSON', nick: 'Iron Mike', ctry: 'EUA', style: 'Pressão • peekaboo', bio: 'Curto, explosivo e com esquiva de cabeça. Hooks e uppercuts mais pesados do elenco.', scale: 1.02, native: 1, color: '#d9283a',
      stats: { power: .96, speed: .86, reach: .30, chin: .80, stamina: .70, defense: .78 }, ai: { aggr: .85, counter: .55, range: 'in', fav: ['d', 'w', 's'], body: .35 } },
    { id: 'holyfield', kind: 'sprite', name: 'EVANDER HOLYFIELD', nick: 'The Real Deal', ctry: 'EUA', style: 'Completo • guerreiro', bio: 'Alcance, fôlego e queixo de ferro. Vence pela consistência e cresce nos rounds finais.', scale: 1.10, native: -1, color: '#8a4fd1',
      stats: { power: .80, speed: .72, reach: .66, chin: .95, stamina: .92, defense: .74 }, ai: { aggr: .62, counter: .5, range: 'mid', fav: ['a', 's', 'd'], body: .3 } },
    { id: 'bastos', kind: 'sprite', name: 'RODRIGO BASTOS', nick: 'Marreta', ctry: 'BRA', style: 'Pancada • slugger', bio: 'Peso-pesado de Itajaí. Lento para começar, mas cada swing dele pode encerrar a noite.', scale: 1.12, sx: 1.05, native: -1, color: '#1f8a4c',
      stats: { power: .97, speed: .52, reach: .52, chin: .90, stamina: .62, defense: .45 }, ai: { aggr: .8, counter: .25, range: 'in', fav: ['f', 'd', 'w'], body: .3 } },
    { id: 'tanaka', kind: 'sprite', name: 'KENJI TANAKA', nick: 'Raio', ctry: 'JPN', style: 'Velocidade • contra-golpe', bio: 'O mais rápido do elenco. Espera o erro e responde com duas, três mãos.', scale: .99, sx: .93, native: 1, color: '#d0202c',
      stats: { power: .56, speed: .98, reach: .55, chin: .60, stamina: .90, defense: .86 }, ai: { aggr: .5, counter: .9, range: 'mid', fav: ['a', 's', 'a'], body: .25 } },
    { id: 'nowak', kind: 'sprite', name: 'VIKTOR NOWAK', nick: 'Muralha', ctry: 'POL', style: 'Jab longo • torre', bio: 'Dois metros de envergadura e um jab que mantém todo mundo do lado de fora.', scale: 1.16, sx: .94, native: -1, color: '#1d3c78',
      stats: { power: .76, speed: .62, reach: .98, chin: .84, stamina: .76, defense: .70 }, ai: { aggr: .55, counter: .4, range: 'out', fav: ['a', 'a', 's'], body: .2 } },
    { id: 'reyes', kind: 'sprite', name: 'DANTE REYES', nick: 'Sombra', ctry: 'MEX', style: 'Corpo a corpo • linha de cintura', bio: 'Trabalha o fígado até a guarda cair. Fôlego infinito e queixo duro.', scale: 1.0, sx: 1.02, native: 1, color: '#c0262d',
      stats: { power: .80, speed: .78, reach: .45, chin: .88, stamina: .96, defense: .60 }, ai: { aggr: .9, counter: .35, range: 'in', fav: ['d', 's', 'w'], body: .6 } },
    { id: 'mensah', kind: 'sprite', name: 'KWAME MENSAH', nick: 'Leão', ctry: 'GHA', style: 'Completo • ângulos', bio: 'De Acra. Mão reta, ângulos estranhos e muita frieza para escolher o momento.', scale: 1.08, sx: .98, native: -1, color: '#2e8b57',
      stats: { power: .82, speed: .80, reach: .72, chin: .76, stamina: .80, defense: .72 }, ai: { aggr: .62, counter: .6, range: 'mid', fav: ['s', 'a', 'd'], body: .3 } },
    { id: 'cole', kind: 'sprite', name: 'MARCUS COLE', nick: 'Gelo', ctry: 'EUA', style: 'Técnico • defensivo', bio: 'Ombro alto, cabeça em movimento, quase impossível de acertar limpo. Ganha nos pontos.', scale: 1.06, sx: .97, native: 1, color: '#57b7e6',
      stats: { power: .64, speed: .86, reach: .80, chin: .70, stamina: .86, defense: .96 }, ai: { aggr: .4, counter: .8, range: 'out', fav: ['a', 's', 'w'], body: .2 } },
  ];
  const byId = id => ROSTER.find(r => r.id === id) || ROSTER[0];

  const ATTACKS = {
    a: { name: 'JAB', hand: 'L', time: .30, hit: .40, range: 205, dmg: 5, cost: 6, kind: 'straight', spr: [4, 6] },
    s: { name: 'DIRETO', hand: 'R', time: .44, hit: .47, range: 228, dmg: 10, cost: 12, kind: 'straight', spr: [5, 7] },
    d: { name: 'HOOK', hand: 'L', time: .50, hit: .48, range: 190, dmg: 13, cost: 16, kind: 'hook', spr: [10, 11] },
    f: { name: 'SWING', hand: 'R', time: .66, hit: .52, range: 240, dmg: 17, cost: 22, kind: 'swing', spr: [8, 9] },
    w: { name: 'UPPERCUT', hand: 'R', time: .55, hit: .50, range: 170, dmg: 15, cost: 18, kind: 'upper', spr: [10, 8] },
  };
  const SKILL = { easy: .22, normal: .5, hard: .82 };
  // dano da CPU contra o jogador humano por dificuldade (calibrado com o cenário 'difficulty' do qa.py)
  const CPU_DMG = { easy: .6, normal: .62, hard: .95 };
  const DMG_SCALE = .38; // calibrado por simulação CPU × CPU (scripts/ring_rivals/qa.py balance)

  /* =========================== IMAGENS =========================== */
  const img = src => { const i = new Image(); i.decoding = 'async'; i.src = BASE + src; return i; };
  const ringImg = img(SP.ring);
  const sprites = {};
  for (const k of Object.keys(SP)) if (k !== 'gallery' && Array.isArray(SP[k])) sprites[k] = SP[k].map(f => ({ ...f, img: img(f.src) }));
  const ready = i => i.complete && i.naturalWidth > 0;

  /* =========================== CONFIG =========================== */
  const SETTINGS_KEY = 'ring-rivals-v31';
  const opts = { diff: 'normal', rounds: 3, rtime: 60, muted: true, p1: 'tyson', p2: 'holyfield', mode: 'cpu' };
  try { Object.assign(opts, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (_) { }
  const saveOpts = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(opts)); } catch (_) { } };

  /* =========================== ÁUDIO =========================== */
  const AU = { ctx: null, master: null, murmur: null, roar: null, excite: 0 };
  function noiseBuf(sec, color = .82) {
    const a = AU.ctx, len = Math.floor(a.sampleRate * sec), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
    let prev = 0; for (let i = 0; i < len; i++) { prev = prev * color + (Math.random() * 2 - 1) * (1 - color); d[i] = prev * 3; }
    return b;
  }
  function ensureAudio() {
    try {
      if (!AU.ctx) {
        const a = AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const comp = a.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(a.destination);
        AU.master = a.createGain(); AU.master.gain.value = .85; AU.master.connect(comp);
        const loop = (buf, type, f, q) => { const s = a.createBufferSource(); s.buffer = buf; s.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = a.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(AU.master); s.start(); return g; };
        AU.murmur = loop(noiseBuf(3, .9), 'lowpass', 700, .7);
        AU.roar = loop(noiseBuf(2.5, .6), 'bandpass', 1100, .6);
      }
      if (AU.ctx.state === 'suspended') AU.ctx.resume();
      syncAudio();
    } catch (_) { }
  }
  const AUDIO_MODES = ['vs', 'intro', 'fight', 'kd', 'bell', 'over'];
  function syncAudio() {
    if (!AU.ctx) return;
    const on = !opts.muted && AUDIO_MODES.includes(G.mode);
    if (!on) { if (AU.ctx.state === 'running') AU.ctx.suspend(); return; }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
    const t = AU.ctx.currentTime; AU.murmur.gain.setTargetAtTime(opts.muted ? 0 : .045, t, .3); AU.roar.gain.setTargetAtTime(opts.muted ? 0 : .01 + AU.excite * .09, t, .25); }
  function tone(type, f1, f2, dur, gain, delay = 0) {
    const a = AU.ctx, t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(25, f2), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(AU.master); o.start(t); o.stop(t + dur + .05);
  }
  function burst(dur, gain, type, f, q = .8, delay = 0, f2) {
    const a = AU.ctx, t = a.currentTime + delay, s = a.createBufferSource(); s.buffer = noiseBuf(dur + .02, .3);
    const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
    const g = a.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(AU.master); s.start(t);
  }
  function sfx(type, power = 1) {
    if (opts.muted) return;
    try {
      ensureAudio();
      switch (type) {
        case 'whoosh': burst(.11 + power * .05, .05 + power * .03, 'bandpass', 900 + power * 500, 1.2, 0, 2600); break;
        case 'hit': burst(.09, .22, 'lowpass', 2400); tone('sine', 150, 60, .14, .35); burst(.04, .12, 'highpass', 3000); break;
        case 'heavy': burst(.16, .32, 'lowpass', 1300); tone('sine', 110, 38, .24, .55); tone('triangle', 190, 70, .12, .2); burst(.05, .15, 'highpass', 2500); break;
        case 'body': burst(.12, .3, 'lowpass', 700); tone('sine', 85, 40, .2, .5); break;
        case 'block': burst(.07, .16, 'bandpass', 1600, 2); tone('square', 220, 140, .06, .05); break;
        case 'parry': tone('triangle', 900, 1300, .12, .12); burst(.06, .12, 'bandpass', 2600, 3); break;
        case 'step': burst(.03, .03, 'bandpass', 2400, 4); break;
        case 'thud': burst(.3, .4, 'lowpass', 400); tone('sine', 70, 30, .35, .6); break;
        case 'bell': for (let i = 0; i < power; i++) { tone('sine', 1180, 1150, 1.1, .16, i * .32); tone('sine', 2360, 2300, .6, .05, i * .32); tone('sine', 590, 580, 1.0, .07, i * .32); } break;
        case 'ko': tone('sawtooth', 90, 34, .5, .12); burst(.4, .25, 'lowpass', 600); excite(1); break;
        case 'count': tone('square', 520, 500, .08, .04); break;
      }
    } catch (_) { }
  }
  function excite(v) { AU.excite = Math.min(1, AU.excite + v); syncAudio(); }


  /* =========================== ESTADO =========================== */
  const G = {
    mode: 'title', prev: null, t: 0, round: 1, clock: 60, p: null, e: null, ref: null, kd: null, timer: 0,
    cam: { x: 640, z: 1, zz: 1, punch: 0, y: 0 }, hitStop: 0, slow: 1, slowT: 0, shake: 0, flash: 0,
    particles: [], texts: [], banners: [], flashes: [], cards: [[], [], []], judgeBias: [0, 0, 0], result: null, letterbox: 0,
    manual: false,
  };
  const keys = new Set(), pressBuf = [];

  function makeFighter(id, x, side, ctrl) {
    const d = byId(id);
    const oc = document.createElement('canvas'); oc.width = 820; oc.height = 600;
    const sil = document.createElement('canvas'); sil.width = 820; sil.height = 600;
    return {
      d, id, kind: d.kind, x, side, ctrl, hp: 100, cap: 100, trailHp: 100, trailHold: 0, st: 100, act: null, react: null, def: null,
      dw: { duck: 0, lean: 0, guard: 0 }, guardT: 9, walk: 0, wphase: 0, wamt: 0, down: null, kdTotal: 0, kdRound: 0, combo: 0, comboT: 0,
      counterReady: 0, lastHit: 9, ph: Math.random() * 6, trail: [], hurt: 0, win: 0, lose: 0, flashT: 0, mash: 0, stepT: 0,
      stats: { thrown: 0, landed: 0, power: 0, dmg: 0, counters: 0, dodges: 0, body: 0, kd: 0 }, rs: null,
      ai: { delay: .8, defT: 0, defMode: null, plan: [], seenId: -1, shuffle: 0, shuffleDir: 0, learn: { straight: 1, hook: 1, swing: 1, upper: 1 } },
      head: { x, y: GROUND - 290 }, glove: null, oc, octx: oc.getContext('2d'), sil, silctx: sil.getContext('2d'),
    };
  }
  const newRoundStats = () => ({ dmg: 0, landed: 0, power: 0, kdScored: 0, thrown: 0 });
  let attackSeq = 0;

  function atkFor(f, k, body) {
    const b = ATTACKS[k], s = f.d.stats, tired = f.st < 15;
    const time = b.time * (1.14 - s.speed * .28) * (tired ? 1.18 : 1);
    return { ...b, k, time, hitT: time * b.hit, range: b.range + (s.reach - .5) * 46 - (body ? 14 : 0), dmg: b.dmg * (.82 + s.power * .36) * (body ? .88 : 1) * (tired ? .72 : 1), cost: b.cost * (body ? .9 : 1) };
  }
  const isHuman = f => f.ctrl === 'human';
  const canAct = f => !f.act && !f.down && (!f.react || (f.react.kind === 'block' && f.react.p > .5) || ((f.react.kind === 'head' || f.react.kind === 'body') && f.react.p > .7)) && G.mode === 'fight';
  const other = f => f === G.p ? G.e : G.p;

  function punch(f, k, alt = false, body = false) {
    if (!canAct(f)) return false;
    const a = atkFor(f, k, body);
    if (f.st < a.cost * .35) { if (isHuman(f)) addText('SEM FÔLEGO', f.x, GROUND - 385, '#9fb7d8', .8, 'lbl'); return false; }
    f.st = Math.max(0, f.st - a.cost);
    const hand = alt ? (a.hand === 'L' ? 'R' : 'L') : a.hand;
    const o = other(f);
    f.act = { ...a, hand, alt, body, t: 0, done: false, id: ++attackSeq, ty: body ? 186 : Math.max(150, GROUND - o.head.y - 6) };
    f.def = null; f.trail = [];
    f.stats.thrown++; f.rs.thrown++;
    if (isHuman(f)) $('status').textContent = a.name + (body ? ' NO CORPO' : '') + (alt ? ' • MÃO OPOSTA' : '');
    sfx('whoosh', a.dmg / 12);
    return true;
  }

  /* =========================== COMBATE =========================== */
  function resolve(f, o, a) {
    const gap = Math.abs(f.x - o.x);
    if (o.down || G.mode !== 'fight') return;
    const gp = f.glove || { x: o.x - f.side * 30, y: GROUND - (a.body ? 190 : 280) };
    if (gap > a.range) { if (isHuman(f)) addText('NO AR', f.x + f.side * 120, GROUND - 345, '#9fb7d8', .6, 'lbl'); f.combo = 0; return; }
    const head = !a.body;
    let dodge = false;
    if (head && o.dw.duck > .55 && a.kind !== 'upper') dodge = true;
    if (o.dw.lean > .55 && (a.kind === 'upper' || (a.kind === 'straight' && gap > a.range - 70))) dodge = true;
    if (!head && o.dw.lean > .55 && gap > a.range - 40) dodge = true;
    if (dodge) {
      addText('ESQUIVA!', o.x, GROUND - 385, '#88e5ff', .75, 'lbl'); o.stats.dodges++; o.counterReady = .55; f.combo = 0;
      sfx('whoosh', .4); if (isHuman(o)) $('status').textContent = 'ESQUIVA — CONTRA-ATAQUE AGORA!';
      return;
    }
    let counter = (o.act && !o.act.done) || f.counterReady > 0;
    let blocked = false, parry = false, mult = 1;
    if (o.dw.guard > .5 && !o.act) {
      if (head) { blocked = true; parry = o.guardT < .15 && a.kind !== 'upper'; mult = a.kind === 'upper' ? .5 : .16; }
      else mult = .68;
    }
    if (head && o.dw.duck > .55 && a.kind === 'upper') { mult *= 1.3; counter = true; }
    if (parry) {
      f.act = null; f.react = { kind: 'stun', p: 0, dur: .46, power: 1 }; o.st = Math.min(100, o.st + 8); o.counterReady = .6;
      addText('BLOQUEIO PERFEITO!', o.x, GROUND - 385, '#9ff0ff', .8, 'lbl'); sparks(gp.x, gp.y, '#a6ecff', 16, 1.1); ring(gp.x, gp.y, '#a6ecff');
      G.hitStop = .08; sfx('parry'); return;
    }
    const atkSt = .6 + .4 * f.st / 100;
    const vsHuman = !isHuman(f) && isHuman(o) ? (CPU_DMG[opts.diff] || 1) : 1;
    const dmg = DMG_SCALE * vsHuman * a.dmg * mult * atkSt * (counter && !blocked ? 1.35 : 1) * (1.12 - o.d.stats.chin * .24);
    o.hp = Math.max(0, o.hp - dmg); o.cap = Math.max(o.hp, o.cap - dmg * (head ? .3 : .46)); o.lastHit = 0; o.trailHold = .45;
    if (!head) o.st = Math.max(0, o.st - dmg * 1.4);
    else if (blocked) o.st = Math.max(0, o.st - a.dmg * .5);
    if (!blocked) {
      o.act = null; o.def = null;
      o.react = { kind: head ? 'head' : 'body', p: 0, dur: .15 + dmg / 45, power: .55 + dmg / 8.5, twist: a.kind === 'hook' || a.kind === 'swing' ? 1 : a.kind === 'upper' ? -.4 : .2 };
      o.hurt = Math.min(1, o.hurt + dmg / 14); o.flashT = .05;
      f.stats.landed++; f.rs.landed++; f.stats.dmg += dmg; f.rs.dmg += dmg;
      if (a.kind !== 'straight') { f.stats.power++; f.rs.power++; }
      if (!head) f.stats.body++;
      if (counter) f.stats.counters++;
      f.combo = f.comboT > 0 ? f.combo + 1 : 1; f.comboT = 1.3;
    } else {
      o.react = { kind: 'block', p: 0, dur: .2, power: .7 }; f.stats.dmg += dmg; f.rs.dmg += dmg * .3;
    }
    f.counterReady = 0;
    o.x = clamp(o.x + f.side * (blocked ? 9 : 6 + dmg * 2.6), XMIN, XMAX);
    // knockdown?
    let kd = o.hp <= 0;
    if (!kd && !blocked && counter && a.kind !== 'straight' && o.hp < 30 && Math.random() < .16) kd = true;
    if (!kd && !blocked && o.hp < 12 && dmg >= 8 && Math.random() < .2) kd = true;
    // efeitos
    const heavy = !blocked && (a.kind !== 'straight' || dmg > 7);
    G.hitStop = kd ? .14 : blocked ? .02 : Math.min(.075, .03 + dmg * .005);
    G.shake = reduceMotion ? 0 : blocked ? 2 : Math.min(16, dmg * 1.2 + (counter ? 3 : 0));
    G.cam.punch = Math.min(.07, dmg * .006);
    if (!blocked) G.flash = heavy ? .09 : .04;
    if (blocked) { sparks(gp.x, gp.y, '#a8dcff', 9, .7); sfx('block'); }
    else {
      sparks(gp.x, gp.y, heavy ? '#ffd27a' : '#fff1c9', heavy ? 22 : 12, heavy ? 1.3 : .9); ring(gp.x, gp.y, heavy ? '#ffcf70' : '#ffffff');
      sweat(o.head.x + f.side * 10, o.head.y + (head ? 0 : 95), f.side, heavy ? 16 : 8);
      if (heavy) G.flashes.push({ t: 0, n: 2 + Math.floor(dmg / 3) });
      sfx(!head ? 'body' : heavy ? 'heavy' : 'hit'); excite(heavy ? .25 : .08);
    }
    if (!blocked) {
      if (counter) addText('CONTRA-GOLPE!', o.x, GROUND - 385, '#ffb347', .9, 'lbl');
      if (f.combo > 1) addText(`${f.combo} GOLPES`, (f.x + o.x) / 2, GROUND - 425, '#ffe08a', .9, 'combo');
      addText(`-${Math.round(dmg)}`, o.x + f.side * 20, GROUND - 350, isHuman(o) ? '#ff8f86' : '#ffe9b0', .7, 'dmg' + o.side);
    } else addText('GUARDA', o.x, GROUND - 385, '#a6dfff', .6, 'lbl');
    if (kd) knockdown(o, f);
  }

  function knockdown(v, a) {
    v.kdTotal++; v.kdRound++; a.stats.kd++; a.rs.kdScored++;
    v.act = null; v.react = null; v.def = null; v.dw = { duck: 0, lean: 0, guard: 0 };
    const tko = v.kdRound >= 3;
    const out = tko || v.cap < 9 || (v.hp <= 0 && v.cap < rand(8, 22));
    v.down = { phase: 'fall', p: 0, t: 0, dur: .72, final: out };
    let riseAt = 99;
    if (!out) riseAt = clamp(Math.round(3 + (1 - v.cap / 100) * 5 + v.kdTotal * 1.2 - v.d.stats.chin * 2.5 + rand(-1, 1.6)), 2, 9);
    G.kd = { v, a, t: 0, count: 0, countT: 0, tko, riseAt, rising: false, resume: 0 };
    v.mash = 0;
    G.mode = 'kd'; G.slow = .5; G.slowT = .55; G.letterbox = 1;
    banner(tko ? 'NOCAUTE TÉCNICO' : 'KNOCKDOWN!', tko ? 'três quedas no round' : '', '#ffd36b', 1.6);
    sfx('ko'); G.flashes.push({ t: 0, n: 14 });
  }

  function updateKD(dt) {
    const K = G.kd, v = K.v, a = K.a;
    K.t += dt;
    // atacante vai para o canto neutro
    const corner = a.x < v.x ? XMIN + 40 : XMAX - 40;
    if (Math.abs(a.x - corner) > 8) walkTo(a, corner, 230, dt); else a.walk = 0;
    a.side = Math.sign(v.x - a.x) || a.side;
    if (K.resume) { K.resume += dt; if (K.resume > .7) { G.kd = null; G.mode = 'fight'; } return; }
    const D = v.down;
    if (!D) return;
    if (D.phase === 'fall') { D.p += dt / D.dur; if (D.p >= 1) { D.phase = 'lying'; D.t = 0; sfx('thud'); G.shake = reduceMotion ? 0 : 10; dust(v.x - v.side * 120, 30); } return; }
    if (D.phase === 'lying') {
      D.t += dt;
      if (K.tko) { if (D.t > 1.4) finish(a, 'TKO'); return; }
      if (D.t > .6) {
        K.countT += dt;
        if (K.countT >= 1) {
          K.countT -= 1; K.count++;
          sfx('count');
          if (K.count >= 10) { finish(a, 'KO'); return; }
          if (!isHuman(v) && K.count >= K.riseAt) startRise(v);
        }
      }
      D.struggle = Math.min(1, D.t / 2) * (D.final ? .6 : 1);
      if (isHuman(v)) { v.mash = Math.max(0, v.mash - dt * .12); if (v.mash >= 1 && K.count >= 2 && !D.final) startRise(v); }
      return;
    }
    if (D.phase === 'rise') {
      D.p += dt / 1.05;
      if (D.p >= 1) {
        v.down = null; v.hp = Math.min(v.cap, Math.max(v.hp, 28 + v.cap * .32)); v.st = Math.max(v.st, 55); v.hurt = .6;
        K.resume = .01; banner('BOX!', '', '#ffffff', .9);
      }
      return;
    }
  }
  function startRise(v) { if (v.down && v.down.phase === 'lying') { v.down.phase = 'rise'; v.down.p = 0; excite(.4); } }
  function mashPress() { const K = G.kd; if (!K || !isHuman(K.v) || !K.v.down || K.v.down.phase !== 'lying') return; K.v.mash = Math.min(1.05, K.v.mash + .11 * (.5 + K.v.cap / 100) * (1 - (K.v.kdTotal - 1) * .1)); }

  /* =========================== ROUNDS E PONTOS =========================== */
  function scoreRound() {
    const P = G.p, E = G.e, rp = P.rs, re = E.rs;
    const pts = r => r.dmg * 1.0 + r.landed * .8 + r.power * 1.2 + 1;
    for (let j = 0; j < 3; j++) {
      const bias = G.judgeBias[j];
      const sp = pts(rp) * (1 + bias + rand(-.08, .08)), se = pts(re) * (1 - bias + rand(-.08, .08));
      let a = 10, b = 10;
      if (Math.abs(sp - se) / Math.max(sp, se) > .06 || Math.random() < .7) { if (sp > se) b = 9; else a = 9; }
      a -= re.kdScored; b -= rp.kdScored;
      if (rp.kdScored && !re.kdScored) a = 10; if (re.kdScored && !rp.kdScored) b = 10;
      G.cards[j].push([Math.max(7, a), Math.max(7, b)]);
    }
  }
  const totals = j => G.cards[j].reduce((s, r) => [s[0] + r[0], s[1] + r[1]], [0, 0]);

  function endRound() {
    G.mode = 'bell'; G.timer = 0; sfx('bell', 3); scoreRound();
    banner(`FIM DO ROUND ${G.round}`, '', '#ffe2a6', 1.6);
    G.p.act = G.e.act = null; G.p.def = G.e.def = null;
  }
  function decision() {
    let pw = 0, ew = 0; const t = [0, 1, 2].map(totals);
    for (const [a, b] of t) { if (a > b) pw++; else if (b > a) ew++; }
    let kind;
    if (pw >= 2 || ew >= 2) { const w = pw > ew ? pw : ew, l = pw > ew ? ew : pw; kind = w === 3 ? 'DECISÃO UNÂNIME' : l === 1 ? 'DECISÃO DIVIDIDA' : 'DECISÃO MAJORITÁRIA'; finish(pw > ew ? G.p : G.e, kind); }
    else finish(null, 'EMPATE');
  }
  function finish(w, method) {
    G.mode = 'over'; G.timer = 0; G.kd = null;
    const l = w ? other(w) : null;
    G.result = { w, l, method, round: G.round, clock: G.clock };
    if (w) { w.win = .001; if (l && !l.down) l.lose = .001; }
    G.slow = method === 'KO' || method === 'TKO' ? .35 : 1; G.slowT = method === 'KO' || method === 'TKO' ? 1.2 : 0;
    banner(method === 'KO' ? 'K.O.!' : method === 'TKO' ? 'NOCAUTE TÉCNICO' : method === 'EMPATE' ? 'EMPATE' : 'FIM DE LUTA', w ? `${w.d.name} VENCE` : '', '#ffd36b', 2.6);
    sfx('bell', method === 'KO' || method === 'TKO' ? 5 : 3); excite(1);
  }

  /* =========================== IA =========================== */
  const COMBOS = [['a'], ['a', 'a'], ['a', 's'], ['a', 's', 'd'], ['s', 'd'], ['a', 'a', 's'], ['d', 'w'], ['w', 'd'], ['s', 'f'], ['a', 'f'], ['d', 's', 'd'], ['a', 's', 'w']];
  function cpu(f, o, dt) {
    const A = f.ai, sk = SKILL[opts.diff] || .5, sty = f.d.ai, S = f.d.stats;
    f.walk = 0;
    if (G.mode !== 'fight' || f.down) { f.def = null; return; }
    A.delay -= dt;
    // leitura do golpe adversário
    if (o.act && !o.act.done && A.seenId !== o.act.id && o.act.t > .05 + (1 - sk) * .1) {
      A.seenId = o.act.id;
      const gap = Math.abs(f.x - o.x), threat = gap < o.act.range + 25;
      const learn = A.learn[o.act.kind] = (A.learn[o.act.kind] || 1) + 1;
      const chance = sk * (opts.diff === 'easy' ? .45 : opts.diff === 'normal' ? .75 : 1) * (.5 + .6 * S.defense) * (f.st < 18 ? .5 : 1) * (1 + Math.min(.4, learn * .03));
      if (threat && !f.act && Math.random() < chance) {
        const k = o.act.kind;
        let mode = o.act.body ? (Math.random() < .5 ? 'lean' : 'guard') : k === 'upper' ? 'lean' : (k === 'hook' || k === 'swing') ? (Math.random() < .65 ? 'duck' : 'guard') : pick(['duck', 'lean', 'guard', 'guard']);
        A.defMode = mode; A.defT = rand(.22, .4); f.react = f.react && f.react.kind === 'block' ? null : f.react;
        if (Math.random() < sty.counter * sk) A.plan = [{ k: mode === 'duck' ? pick(['w', 'd']) : mode === 'lean' ? 's' : pick(['a', 's']), alt: Math.random() < .3 }];
        if (mode === 'guard') f.guardT = Math.random() < sk * .5 ? 0 : .2;
      }
    }
    if (A.defT > 0) { A.defT -= dt; f.def = f.act ? null : A.defMode; return; }
    f.def = null;
    const gap = Math.abs(f.x - o.x), dirTo = Math.sign(o.x - f.x) || 1;
    const tired = f.st < 25;
    let want = sty.range === 'in' ? 158 : sty.range === 'out' ? 222 : 190;
    if (tired) want += 55;
    // pune adversário atordoado
    if (o.react && o.react !== A.seenReact && (o.react.kind === 'stun' || o.react.kind === 'head' || o.react.kind === 'body')) {
      A.seenReact = o.react;
      if (!A.plan.length && A.delay < .35 && Math.random() < sk * (o.react.kind === 'stun' ? .9 : .4)) A.plan = [{ k: pick(['d', 'f', 'w', 's']), alt: Math.random() < .4 }];
    }
    A.gapT = Math.max(0, (A.gapT || 0) - dt);
    if (A.plan.length && canAct(f) && A.gapT <= 0) {
      const nx = A.plan[0], rg = atkFor(f, nx.k, nx.body).range;
      if (gap <= rg - 4) { A.plan.shift(); punch(f, nx.k, nx.alt, nx.body); A.gapT = opts.diff === 'easy' ? rand(.25, .45) : opts.diff === 'hard' ? rand(.02, .1) : rand(.14, .28); if (!A.plan.length) A.delay = (opts.diff === 'easy' ? rand(1.2, 2.1) : opts.diff === 'hard' ? rand(.3, .7) : rand(.8, 1.5)) * (1.35 - sty.aggr * .5); return; }
      move(f, dirTo * speedOf(f), dt); return;
    }
    if (A.delay <= 0 && canAct(f) && !tired) {
      const inRange = gap < atkFor(f, 's', false).range - 6;
      if (inRange && Math.random() < .55 + sty.aggr * .4) {
        let c = pick(COMBOS);
        if (Math.random() < .5) c = c.map(k => sty.fav.includes(k) || Math.random() < .5 ? k : pick(sty.fav));
        A.plan = c.map((k, i) => ({ k, alt: k === 'd' && i > 0 ? Math.random() < .5 : Math.random() < .2, body: (k === 'd' || k === 's' || k === 'a') && Math.random() < sty.body * .55 }));
        if (opts.diff === 'easy') A.plan = A.plan.slice(0, 1 + (Math.random() < .3)); else if (opts.diff === 'normal') A.plan = A.plan.slice(0, 3);
        return;
      }
      if (!inRange) { move(f, dirTo * speedOf(f), dt); return; }
      A.defMode = Math.random() < .5 ? 'guard' : 'lean'; A.defT = .25; A.delay = rand(.2, .5); return;
    }
    // distância
    A.shuffle -= dt;
    if (A.shuffle <= 0) { A.shuffle = rand(.25, .7); A.shuffleDir = pick([-1, 0, 0, 1]); }
    if (gap > want + 22) move(f, dirTo * speedOf(f), dt);
    else if (gap < want - 22) move(f, -dirTo * speedOf(f) * .85, dt);
    else if (A.shuffleDir) move(f, A.shuffleDir * dirTo * speedOf(f) * .5, dt);
    if (tired && gap < 200 && Math.random() < dt * 2) { A.defMode = 'guard'; A.defT = .5; }
  }
  const speedOf = f => 215 * (.85 + f.d.stats.speed * .3);
  function move(f, dx, dt) {
    if (f.act || f.down || (f.react && f.react.kind !== 'block') || f.def) { f.walk = 0; return; }
    f.x = clamp(f.x + dx * dt, XMIN, XMAX); f.walk = Math.sign(dx) * f.side;
  }
  function walkTo(f, x, sp, dt) { const d = x - f.x; f.x += Math.sign(d) * Math.min(Math.abs(d), sp * dt); f.walk = Math.sign(d) * f.side; }

  /* =========================== CONTROLE HUMANO =========================== */
  const PUNCH_KEYS = ['a', 's', 'd', 'f', 'w'];
  function human(f, o, dt) {
    f.walk = 0;
    if (G.mode !== 'fight') { f.def = null; return; }
    const ks = allKeys();
    const wantDef = ks.has('ArrowDown') ? 'duck' : ks.has('ArrowUp') ? 'lean' : ks.has(' ') ? 'guard' : null;
    if (wantDef === 'guard' && f.def !== 'guard') f.guardT = 0;
    // golpes do buffer (permite encadear combos)
    while (pressBuf.length && G.t - pressBuf[0].t > .28) pressBuf.shift();
    if (canAct(f)) {
      let k = null;
      if (pressBuf.length) k = pressBuf.shift().k;
      else for (const kk of PUNCH_KEYS) if (ks.has(kk)) { k = kk; break; }
      if (k && punch(f, k, ks.has('Shift'), ks.has('ArrowDown'))) return;
    }
    f.def = (!f.act && !f.down) ? wantDef : null;
    const dir = Number(ks.has('ArrowRight')) - Number(ks.has('ArrowLeft'));
    if (dir) move(f, dir * speedOf(f), dt);
  }

  /* gamepad */
  const gpKeys = new Set(); let gpPrev = [];
  function pollPad() {
    gpKeys.clear();
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && [...pads].find(Boolean);
    if (!gp) return;
    const b = i => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes || [];
    if (b(14) || ax[0] < -.45) gpKeys.add('ArrowLeft');
    if (b(15) || ax[0] > .45) gpKeys.add('ArrowRight');
    if (b(13) || ax[1] > .55) gpKeys.add('ArrowDown');
    if (b(12) || ax[1] < -.55) gpKeys.add('ArrowUp');
    if (b(4) || b(6)) gpKeys.add(' ');
    if (b(7)) gpKeys.add('Shift');
    const map = { 2: 'a', 3: 's', 1: 'd', 5: 'f', 0: 'w' };
    for (const i in map) { if (b(+i) && !gpPrev[i]) keyPress(map[i]); }
    if (b(9) && !gpPrev[9]) pauseToggle();
    gpPrev = gp.buttons.map(x => x.pressed);
  }
  const allKeys = () => gpKeys.size ? new Set([...keys, ...gpKeys]) : keys;

  /* =========================== ATUALIZAÇÃO =========================== */
  function updateFighter(f, o, dt) {
    f.lastHit += dt; f.flashT = Math.max(0, f.flashT - dt); f.hurt = Math.max(0, f.hurt - dt * .08);
    f.counterReady = Math.max(0, f.counterReady - dt); f.comboT = Math.max(0, f.comboT - dt); f.guardT += dt;
    if (f.trailHold > 0) f.trailHold -= dt; else f.trailHp = Math.max(f.hp, f.trailHp - dt * 26);
    if (f.trailHp < f.hp) f.trailHp = f.hp;
    for (const k of ['duck', 'lean', 'guard']) f.dw[k] = lerp(f.dw[k], f.def === k ? 1 : 0, 1 - Math.exp(-dt * 16));
    if (f.react) { f.react.p += dt / f.react.dur; if (f.react.p >= 1) f.react = null; }
    if (f.win) f.win = Math.min(1, f.win + dt * 2.5); if (f.lose) f.lose = Math.min(1, f.lose + dt * 1.5);
    if (!f.down && G.mode !== 'over') {
      f.st = Math.min(100, f.st + dt * (f.act ? 3 : f.def === 'guard' ? 7 : 15) * (.65 + .7 * f.d.stats.stamina));
      if (f.lastHit > 2.5 && f.hp < f.cap) f.hp = Math.min(f.cap, f.hp + dt * .8);
    }
    if (f.act) {
      const a = f.act; a.t += dt;
      if (!a.done && a.t >= a.hitT) { a.done = true; resolve(f, o, a); }
      if (f.act && f.act.t >= f.act.time) f.act = null;
    }
    const moving = f.walk !== 0;
    f.wamt = lerp(f.wamt, moving ? 1 : 0, 1 - Math.exp(-dt * 10));
    if (moving) { f.wphase += dt * 11; f.stepT -= dt; if (f.stepT <= 0) { f.stepT = .29; if (Math.random() < .5) sfx('step'); } }
    if (!f.down && !f.act && G.mode !== 'kd') f.side = Math.sign(o.x - f.x) || f.side;
  }

  function step(rawDt) {
    G.t += rawDt;
    if (G.mode === 'pause' || G.mode === 'title' || G.mode === 'select' || G.mode === 'between' || G.mode === 'results') { updateFX(rawDt * .3); return; }
    if (G.slowT > 0) { G.slowT -= rawDt; if (G.slowT <= 0) G.slow = 1; }
    if (G.hitStop > 0) { G.hitStop -= rawDt; updateFX(rawDt * .25); updateCam(rawDt); return; }
    const dt = rawDt * G.slow;
    const P = G.p, E = G.e;
    if (G.mode === 'vs') { G.timer += rawDt; if (G.timer > 2.6) startRound(); updateFX(dt); updateCam(rawDt); updateFighter(P, E, dt); updateFighter(E, P, dt); return; }
    if (G.mode === 'intro') {
      G.timer += dt;
      walkTo(P, 470, 200, dt); walkTo(E, 810, 200, dt);
      if (G.timer > 2.25) { G.mode = 'fight'; banner('LUTE!', '', '#ff5468', .9); sfx('bell', 1); excite(.3); }
    }
    if (G.mode === 'fight') {
      G.clock = Math.max(0, G.clock - dt);
      (isHuman(P) ? human : cpu)(P, E, dt);
      (isHuman(E) ? human : cpu)(E, P, dt);
      // distância mínima (clinch)
      if (Math.abs(E.x - P.x) < MINGAP && !P.down && !E.down) { const m = (E.x + P.x) / 2, s = Math.sign(E.x - P.x) || 1; P.x = clamp(m - s * MINGAP / 2, XMIN, XMAX); E.x = clamp(m + s * MINGAP / 2, XMIN, XMAX); if (Math.abs(E.x - P.x) < MINGAP) { if (P.x <= XMIN + 1 || P.x >= XMAX - 1) E.x = P.x + s * MINGAP; else P.x = E.x - s * MINGAP; } }
      if (G.clock <= 0 && G.mode === 'fight') endRound();
    }
    if (G.mode === 'kd') updateKD(dt);
    if (G.mode === 'bell') {
      G.timer += dt; P.walk = E.walk = 0; P.def = E.def = null;
      if (G.timer > 2.0) { if (G.round >= opts.rounds) decision(); else showBetween(); }
    }
    if (G.mode === 'over') {
      G.timer += dt;
      for (const f of [P, E]) f.walk = 0;
      if (G.timer > 3.2 && !G.resultsShown) { G.resultsShown = true; showResults(); }
    }
    updateFighter(P, E, dt); updateFighter(E, P, dt);
    updateFX(dt); updateCam(rawDt);
    AU.excite = Math.max(0, AU.excite - rawDt * .18); if (Math.random() < rawDt * 2) syncAudio();
  }

  /* =========================== CÂMERA =========================== */
  function updateCam(dt) {
    const P = G.p, E = G.e, C = G.cam; if (!P) return;
    let cx = (P.x + E.x) / 2, gap = Math.abs(P.x - E.x);
    let zt = clamp(W / (gap + 560), 1.0, 1.2);
    if (G.mode === 'vs') zt = 1.0;
    if (G.mode === 'kd' && G.kd) { cx = lerp(cx, G.kd.v.x - G.kd.v.side * 90, .5); zt = G.kd.v.down && G.kd.v.down.phase === 'fall' ? 1.28 : 1.12; }
    if (G.mode === 'over' && G.result && G.result.w) { cx = lerp(cx, G.result.w.x, .35); zt = 1.18; }
    C.punch = Math.max(0, C.punch - dt * .35);
    const k = 1 - Math.exp(-dt * 3.2);
    C.z = lerp(C.z, zt, k);
    const zz = C.z + C.punch, half = W / 2 / zz;
    C.x = clamp(lerp(C.x, cx, k), half, W - half);
    C.zz = zz;
    G.letterbox = Math.max(0, G.letterbox - dt * (G.mode === 'kd' ? 0 : .8));
  }
  const groundY = () => GROUND + (G.cam.zz - 1) * 140;
  function worldTransform(c, parallax = 1) {
    const C = G.cam, z = 1 + (C.zz - 1) * parallax, cx = 640 + (C.x - 640) * parallax;
    const gy = GROUND + (C.zz - 1) * 140 * parallax;
    c.setTransform(z, 0, 0, z, W / 2 - cx * z, gy - GROUND * z);
  }

  /* =========================== EFEITOS =========================== */
  function addText(t, x, y, color = '#fff', life = .75, key = null) { if (key) G.texts = G.texts.filter(q => q.key !== key); G.texts.push({ t, x, y, color, life, max: life, key }); }
  function banner(text, sub, color, dur) { G.banners.push({ text, sub, color, t: 0, dur }); }
  function sparks(x, y, color, n, power) {
    for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), s = rand(120, 520) * power; G.particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: rand(.12, .32), max: .32, color, w: rand(2, 4) }); }
    G.particles.push({ kind: 'star', x, y, life: .14, max: .14, color, r: 40 * power });
  }
  function ring(x, y, color) { G.particles.push({ kind: 'ring', x, y, life: .26, max: .26, color }); }
  function sweat(x, y, dir, n) { for (let i = 0; i < n; i++) G.particles.push({ kind: 'drop', x: x + rand(-10, 10), y: y + rand(-14, 14), vx: dir * rand(90, 380), vy: rand(-260, 40), life: rand(.35, .7), max: .7, color: 'rgba(220,240,255,.85)', w: rand(2, 4.5) }); }
  function dust(x, n) { for (let i = 0; i < n; i++) G.particles.push({ kind: 'dust', x: x + rand(-170, 170), y: GROUND - rand(0, 10), vx: rand(-90, 90), vy: rand(-80, -20), life: rand(.5, 1.1), max: 1.1, r: rand(10, 26) }); }
  function updateFX(dt) {
    for (const a of G.particles) { a.life -= dt; if (a.vx != null) { a.x += a.vx * dt; a.y += a.vy * dt; if (a.kind !== 'dust') a.vy += 900 * dt; else { a.vx *= .96; a.r += dt * 20; } } }
    G.particles = G.particles.filter(a => a.life > 0);
    for (const t of G.texts) { t.y -= 46 * dt; t.life -= dt; } G.texts = G.texts.filter(t => t.life > 0);
    for (const b of G.banners) b.t += dt; G.banners = G.banners.filter(b => b.t < b.dur);
    for (const f of G.flashes) f.t += dt; G.flashes = G.flashes.filter(f => f.t < 1.2);
    G.shake = Math.max(0, G.shake - dt * 40); G.flash = Math.max(0, G.flash - dt * .9);
  }

  /* =========================== DESENHO DOS LUTADORES =========================== */
  function motionCommon(f) {
    const m = { t: G.t, ph: f.ph, dw: f.dw, tired: f.st < 30 ? (30 - f.st) / 30 : 0 };
    if (f.wamt > .02) m.walk = { phase: f.wphase, dir: f.walk || 1, amt: f.wamt };
    if (f.act) m.attack = { k: f.act.k, hand: f.act.hand, body: f.act.body, p: Math.min(1, f.act.t / f.act.time), i: f.act.hit, reach: 0, ty: f.act.ty };
    if (f.react) m.react = f.react;
    if (f.down) m.down = f.down;
    if (f.win) m.win = f.win; if (f.lose) m.lose = f.lose;
    return m;
  }

  function spriteMotion(f, m) {
    const S = { set: f.id, idx: 0, dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, lean: 0, twist: 0, head: 0, drop: 0 };
    const t = G.t;
    if (m.down) {
      const D = m.down;
      if (D.phase === 'fall') { const buck = Math.min(1, D.p / .18), fp = clamp((D.p - .08) / .92, 0, 1), fe = fp * fp; S.idx = 3; S.sy = 1 - .1 * buck; S.head = -22 * buck; S.lean = -24 * buck; S.rot = -1.5 * fe; S.drop = -46 * fe; S.dx = -30 * fe; }
      else if (D.phase === 'lying') { const tt = D.t, b = Math.exp(-tt * 6) * Math.sin(tt * 22) * .06; S.idx = 3; S.rot = -1.5 + b + (D.struggle ? Math.sin(tt * 3) * .06 * D.struggle : 0); S.drop = -46; S.dx = -30; }
      else { const q = ease(D.p), k = 1 - q; S.idx = 3; S.rot = -1.5 * k * k; S.drop = -46 * k; S.dx = -30 * k; S.sy = 1 - .12 * Math.sin(Math.PI * D.p); S.lean = 12 * Math.sin(Math.PI * D.p); }
      return S;
    }
    if (m.win) { S.set = f.id + 'turn'; S.idx = 2; const j = Math.abs(Math.sin(t * 6)); S.dy = -j * 10 * m.win; S.sy = 1 + j * .02; return S; }
    if (m.lose) { S.idx = 3; S.lean = -6; S.head = 6; S.sy = .97; return S; }
    if (m.react && m.react.kind !== 'block') {
      const R = m.react, p = R.p, imp = p < .18 ? easeOut(p / .18) : 1 - ease((p - .18) / .82), pw = clamp(R.power, .4, 1.7);
      if (R.kind === 'body') { S.idx = 3; S.lean = 14 * imp * pw; S.sy = 1 - .07 * imp; S.dx = -8 * imp; }
      else if (R.kind === 'stun') { S.idx = 0; S.lean = -14 * imp; S.head = -8 * imp; S.dx = -6 * imp; S.rot = -.05 * imp; }
      else { S.idx = 0; S.head = -18 * imp * pw; S.lean = -14 * imp * pw; S.dx = -14 * imp * pw; S.rot = -.06 * imp * pw; S.twist = .12 * imp * Math.abs(R.twist || 0); }
      return S;
    }
    if (m.attack) {
      const A = m.attack, p = A.p, i = A.i, pre = p < i ? p / i : 1, post = p > i ? (p - i) / (1 - i) : 0;
      const ext = p < i ? ease(clamp((pre - .15) / .85, 0, 1)) : 1 - ease(post), anti = p < i ? Math.max(0, Math.sin(Math.PI * Math.min(1, pre / .4))) * (pre < .4 ? 1 : 0) : 0;
      const fr = ATTACKS[A.k].spr, alt = A.hand !== ATTACKS[A.k].hand;
      S.idx = p < i * .55 ? (A.k === 'w' || A.body ? 3 : 0) : p < i ? 3 : fr[alt ? 1 : 0];
      if (p > i && post > .65) S.idx = 0;
      const kind = ATTACKS[A.k].kind;
      S.dx = 22 * ext - 8 * anti; S.lean = 16 * ext - 10 * anti; S.twist = .1 * anti - .06 * ext;
      if (kind === 'hook') { S.rot = -.08 * ext + .1 * anti; S.lean += 6 * ext; S.dy = -4 * Math.sin(Math.PI * ext); }
      if (kind === 'swing') { S.rot = -.1 * ext + .12 * anti; S.lean = 28 * ext - 16 * anti; S.dx = 32 * ext - 12 * anti; }
      if (kind === 'upper') { const dip = p < i ? Math.sin(Math.PI * Math.min(1, pre * 1.15)) : 0; S.sy = 1 - .1 * dip + .04 * ext; S.dy = -18 * ext * (p > i ? 1 - post : 1); S.lean = 10 * ext - 8 * dip; }
      if (A.body) { S.sy *= 1 - .08 * ext; S.lean += 10 * ext; S.dy += 6 * ext; }
      return S;
    }
    const dw = m.dw;
    if (dw.duck > .3) { S.idx = 3; S.sy = 1 - .28 * dw.duck; S.lean = 16 * dw.duck; S.dx = 8 * dw.duck; return S; }
    if (dw.lean > .3) { S.idx = 0; S.lean = -30 * dw.lean; S.head = -6 * dw.lean; S.dx = -12 * dw.lean; return S; }
    if (dw.guard > .3) { S.idx = 0; S.sy = 1 - .04 * dw.guard; S.dx = -4 * dw.guard; S.lean = 4 * dw.guard; S.twist = .05; return S; }
    if (m.walk && m.walk.amt > .3) { const ph = m.walk.phase / Math.PI; S.idx = [0, 2, 3, 1][Math.floor(ph) % 4]; S.dy = -Math.abs(Math.sin(m.walk.phase)) * 6; S.lean = m.walk.dir * 5; return S; }
    const bounce = (Math.sin(t * 7.2 + f.ph) + 1) / 2;
    S.idx = bounce > .58 ? 1 : 0; S.dy = -2 - bounce * 5; S.sy = 1 + bounce * .025; S.lean = Math.sin(t * 2.3 + f.ph) * 4; S.twist = Math.sin(t * 2.3 + f.ph) * .04;
    if (m.tired) { S.lean -= 6 * m.tired; S.sy -= .03 * m.tired; }
    return S;
  }

  function drawSpriteWarp(c, fr, S, native) {
    const N = 16, h = fr.h, im = fr.img;
    for (let i = 0; i < N; i++) {
      const y0 = Math.floor(i * h / N), y1 = Math.floor((i + 1) * h / N), hn = 1 - (y0 + y1) / 2 / h;
      const off = (S.lean * Math.pow(hn, 1.6) + (hn > .78 ? S.head * (hn - .78) / .22 : 0)) * native;
      const sxB = 1 - S.twist * Math.max(0, (hn - .4) / .6) * 1.6;
      c.drawImage(im, 0, y0, fr.w, y1 - y0 + 1, -fr.ax * sxB + off, -fr.base + y0, fr.w * sxB, y1 - y0 + 1);
    }
  }

  function renderSprite(f, c, m) {
    const S = spriteMotion(f, m), set = sprites[S.set] || sprites[f.id], fr = set[S.idx] || set[0];
    if (!ready(fr.img)) return null;
    const sc = f.d.scale, wx = f.d.sx || 1, native = S.set.endsWith('turn') ? 1 : f.d.native;
    c.save();
    c.translate(S.dx, S.dy + S.drop); c.rotate(S.rot);
    c.scale(sc * wx * S.sx * native, sc * S.sy);
    drawSpriteWarp(c, fr, S, native);
    c.restore();
    const out = {};
    if (fr.gl && fr.gl[0]) {
      const [gx, gy] = fr.gl[0], hn = -gy / fr.h;
      const lx = gx + S.lean * Math.pow(hn, 1.6);
      const x0 = sc * wx * S.sx * lx, y0 = sc * S.sy * gy, cr = Math.cos(S.rot), sr = Math.sin(S.rot);
      out.gF = { x: S.dx + x0 * cr - y0 * sr, y: S.dy + S.drop + x0 * sr + y0 * cr };
    }
    const hy = -(fr.base - 34) * sc * S.sy, hx = (S.lean + S.head) * sc;
    out.head = { x: S.dx + hx * Math.cos(S.rot) - hy * Math.sin(S.rot), y: S.dy + S.drop + hx * Math.sin(S.rot) + hy * Math.cos(S.rot) };
    return out;
  }

  const AX = 410, AY = 540; // âncora no canvas do lutador
  function renderFighter(f) {
    const c = f.octx, m = motionCommon(f);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, f.oc.width, f.oc.height);
    c.translate(AX, AY); c.scale(f.side, 1);
    const out = renderSprite(f, c, m);
    c.setTransform(1, 0, 0, 1, 0, 0);
    // gradação de luz da arena
    c.globalCompositeOperation = 'source-atop';
    const g = c.createLinearGradient(0, AY - 360, 0, AY);
    g.addColorStop(0, 'rgba(255,236,205,.16)'); g.addColorStop(.45, 'rgba(255,236,205,0)'); g.addColorStop(.75, 'rgba(10,18,50,.12)'); g.addColorStop(1, 'rgba(8,14,40,.38)');
    c.fillStyle = g; c.fillRect(0, 0, f.oc.width, f.oc.height);
    if (f.flashT > 0) { c.fillStyle = `rgba(255,246,230,${Math.min(.2, f.flashT * 4)})`; c.fillRect(0, 0, f.oc.width, f.oc.height); }
    c.globalCompositeOperation = 'source-over';
    // silhueta (sombra + recorte)
    const s = f.silctx; s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, f.sil.width, f.sil.height); s.drawImage(f.oc, 0, 0);
    s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, f.sil.width, f.sil.height); s.globalCompositeOperation = 'source-over';
    // pontos para os efeitos
    if (out) {
      if (out.head) f.head = { x: f.x + f.side * out.head.x, y: GROUND + out.head.y };
      let gp = null;
      if (out.gF) gp = out.gF;
      f.glove = gp ? { x: f.x + f.side * gp.x, y: GROUND + gp.y } : null;
    }
    if (f.act && f.glove) {
      const p = f.act.t / f.act.time, i = f.act.hit;
      if (p > i * .3 && p < i + .12) f.trail.push({ x: f.glove.x, y: f.glove.y, t: G.t });
    }
    f.trail = f.trail.filter(q => G.t - q.t < .14);
  }

  function compositeFighter(f, depthScale = 1, yOff = 0, alpha = 1) {
    const x = f.x, gy = GROUND + yOff;
    // sombra projetada no tablado
    ctx.save(); ctx.globalAlpha = .3 * alpha;
    ctx.translate(x, gy); ctx.transform(1, 0, -.42, .13, 0, 0); ctx.scale(depthScale, depthScale);
    ctx.drawImage(f.sil, -AX, -AY);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = .5 * alpha;
    const cs = ctx.createRadialGradient(x, gy + 2, 4, x, gy + 2, 95 * depthScale);
    cs.addColorStop(0, 'rgba(4,8,24,.75)'); cs.addColorStop(1, 'rgba(4,8,24,0)');
    ctx.fillStyle = cs; ctx.beginPath(); ctx.ellipse(x, gy + 2, (f.down && f.down.phase !== 'fall' ? 170 : 92) * depthScale, 16 * depthScale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.translate(x, gy); ctx.scale(depthScale, depthScale);
    // luz de recorte (refletores atrás e acima)
    ctx.globalAlpha = .3 * alpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(rimOf(f), -AX + 1.5 * -f.side, -AY - 2);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = alpha;
    ctx.drawImage(f.oc, -AX, -AY);
    ctx.restore();
  }
  // canvas com a silhueta pintada de azul-claro, usado como rim light
  const rimCache = new WeakMap();
  function rimOf(f) {
    let r = rimCache.get(f);
    if (!r) { r = document.createElement('canvas'); r.width = f.sil.width; r.height = f.sil.height; rimCache.set(f, r); }
    const c = r.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, r.width, r.height); c.drawImage(f.sil, 0, 0);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgba(150,190,255,.55)'; c.fillRect(0, 0, r.width, r.height);
    return r;
  }

  function drawTrail(f) {
    const tr = f.trail; if (tr.length < 2 || !f.act) return;
    const kind = f.act.kind, heavy = kind !== 'straight';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) {
      const a = tr[i - 1], b = tr[i], k = i / tr.length;
      ctx.strokeStyle = heavy ? `rgba(255,${170 + 60 * k | 0},90,${.42 * k})` : `rgba(210,230,255,${.36 * k})`;
      ctx.lineWidth = (heavy ? 30 : 18) * k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }

  /* =========================== DESENHO DA CENA =========================== */
  // corda da frente, desfocada (pré-renderizada)
  const front = document.createElement('canvas'); front.width = W; front.height = 120;
  (() => {
    const c = front.getContext('2d'); c.filter = 'blur(5px)';
    const rope = (y, col, w) => { const g = c.createLinearGradient(0, y - w / 2, 0, y + w / 2); g.addColorStop(0, col[0]); g.addColorStop(.5, col[1]); g.addColorStop(1, col[2]); c.fillStyle = g; c.fillRect(-20, y - w / 2, W + 40, w); };
    rope(78, ['#ff8a8a', '#c41f2c', '#4a0710'], 22);
    rope(112, ['#f4f4f4', '#b9bfc9', '#4b5058'], 22);
  })();

  function drawBackground() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1120'; ctx.fillRect(0, 0, W, H);
    worldTransform(ctx, .55);
    if (ready(ringImg)) ctx.drawImage(ringImg, -20, -12, W + 40, H + 24);
    // flashes de fotógrafos na plateia
    for (const fl of G.flashes) {
      if (!fl.pts) fl.pts = Array.from({ length: fl.n }, () => ({ x: rand(40, W - 40), y: rand(250, 520), d: rand(0, .5) }));
      for (const p of fl.pts) { const tt = fl.t - p.d; if (tt < 0 || tt > .14) continue; const a = 1 - tt / .14; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 34); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(.25, `rgba(220,235,255,${a * .5})`); g.addColorStop(1, 'rgba(220,235,255,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - 34, p.y - 34, 68, 68); }
    }
    if (Math.random() < .012) G.flashes.push({ t: 0, n: 1 });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // fachos de luz em movimento
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const x = 640 + Math.sin(G.t * .23 + i * 2.1) * 420, top = -20;
      const g = ctx.createLinearGradient(x, top, x, H);
      g.addColorStop(0, 'rgba(190,215,255,.10)'); g.addColorStop(1, 'rgba(190,215,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 30, top); ctx.lineTo(x + 30, top); ctx.lineTo(x + 230, H); ctx.lineTo(x - 230, H); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // poça de luz no tablado onde estão os lutadores
    worldTransform(ctx, 1);
    if (G.p) { const cx = (G.p.x + G.e.x) / 2; const g = ctx.createRadialGradient(cx, GROUND, 20, cx, GROUND, 520); g.addColorStop(0, 'rgba(255,240,220,.16)'); g.addColorStop(1, 'rgba(255,240,220,0)'); ctx.fillStyle = g; ctx.fillRect(cx - 560, GROUND - 120, 1120, 240); }
  }

  function drawParticles() {
    ctx.save();
    for (const a of G.particles) {
      const k = clamp(a.life / a.max, 0, 1);
      if (a.kind === 'spark') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = a.color; ctx.globalAlpha = k; ctx.lineWidth = a.w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - a.vx * .03, a.y - a.vy * .03); ctx.stroke(); }
      else if (a.kind === 'star') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.fillStyle = a.color; ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(G.t * 4); const r = a.r * (1.4 - k * .4); ctx.beginPath(); for (let i = 0; i < 16; i++) { const rr = i % 2 ? r * .22 : r; const an = i / 16 * Math.PI * 2; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); ctx.restore(); }
      else if (a.kind === 'ring') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k * .8; ctx.strokeStyle = a.color; ctx.lineWidth = 4 * k + 1; ctx.beginPath(); ctx.arc(a.x, a.y, 70 * (1 - k) + 10, 0, Math.PI * 2); ctx.stroke(); }
      else if (a.kind === 'drop') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; ctx.fillStyle = a.color; ctx.beginPath(); ctx.ellipse(a.x, a.y, a.w, a.w * .7, 0, 0, Math.PI * 2); ctx.fill(); }
      else if (a.kind === 'dust') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k * .35; ctx.fillStyle = '#9aa7c4'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
    for (const t of G.texts) {
      ctx.globalAlpha = Math.min(1, t.life / t.max * 3);
      ctx.font = '900 italic 24px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#070a14'; ctx.fillStyle = t.color;
      ctx.strokeText(t.t, t.x, t.y); ctx.fillText(t.t, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawOverlay() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(front, 0, H - 92 + (G.cam.zz - 1) * 60, W, 120);
    const v = ctx.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, H * .95);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    if (G.flash > 0) { ctx.fillStyle = `rgba(255,228,170,${G.flash * .7})`; ctx.fillRect(0, 0, W, H); }
    const lb = G.mode === 'kd' ? Math.min(1, (G.kd ? G.kd.t : 0) * 3) : G.letterbox;
    if (lb > 0) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 54 * lb); ctx.fillRect(0, H - 54 * lb, W, 54 * lb); }
    // banners
    for (const b of G.banners) {
      const p = b.t / b.dur, inn = Math.min(1, b.t / .18), out = p > .8 ? 1 - (p - .8) / .2 : 1;
      const s = (1.5 - .5 * easeOut(inn));
      ctx.save(); ctx.globalAlpha = out * inn; ctx.translate(W / 2, H * .4); ctx.scale(s, s);
      ctx.font = '950 italic 92px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const g = ctx.createLinearGradient(0, -50, 0, 40); g.addColorStop(0, '#fffbe8'); g.addColorStop(.5, b.color); g.addColorStop(1, '#a3561d');
      ctx.lineWidth = 12; ctx.strokeStyle = '#1a0b05'; ctx.strokeText(b.text, 0, 0); ctx.fillStyle = g; ctx.fillText(b.text, 0, 0);
      if (b.sub) { ctx.font = '800 26px system-ui,sans-serif'; ctx.lineWidth = 6; ctx.strokeText(b.sub, 0, 70); ctx.fillStyle = '#fff'; ctx.fillText(b.sub, 0, 70); }
      ctx.restore();
    }
    // contagem
    const K = G.kd;
    if (K && K.count > 0 && K.v.down) {
      const fr = K.countT, s = 1.6 - .6 * easeOut(Math.min(1, fr / .2));
      ctx.save(); ctx.translate(W / 2, H * .3); ctx.scale(s, s); ctx.globalAlpha = 1 - Math.max(0, fr - .7) / .3;
      ctx.font = '950 italic 130px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 14; ctx.strokeStyle = '#140705'; ctx.strokeText(K.count, 0, 0); ctx.fillStyle = K.count >= 8 ? '#ff5a4f' : '#ffe9a8'; ctx.fillText(K.count, 0, 0);
      ctx.restore();
    }
    if (K && isHuman(K.v) && K.v.down && K.v.down.phase === 'lying' && !K.v.down.final) {
      const x = W / 2 - 180, y = H - 120;
      ctx.fillStyle = 'rgba(5,9,20,.78)'; ctx.fillRect(x - 10, y - 34, 380, 70);
      ctx.font = '800 17px system-ui,sans-serif'; ctx.fillStyle = '#ffe2a6'; ctx.textAlign = 'center'; ctx.fillText('APERTE OS GOLPES SEM PARAR PARA LEVANTAR', W / 2, y - 12);
      ctx.fillStyle = '#2a3348'; ctx.fillRect(x, y, 360, 16); ctx.fillStyle = K.v.mash > .8 ? '#7fe07a' : '#f2c14e'; ctx.fillRect(x, y, 360 * Math.min(1, K.v.mash), 16);
    }
    if (G.mode === 'pause') { ctx.fillStyle = 'rgba(4,8,18,.55)'; ctx.fillRect(0, 0, W, H); }
  }

  function drawVS() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const t = G.timer, a = Math.min(1, t / .35);
    ctx.fillStyle = `rgba(4,6,14,${.72 * a})`; ctx.fillRect(0, 0, W, H);
    const slide = 1 - easeOut(Math.min(1, t / .5));
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [f, x, col] of [[G.p, 300, G.p.d.color], [G.e, 980, G.e.d.color]]) { const g = ctx.createRadialGradient(x, 420, 20, x, 420, 380); g.addColorStop(0, col + '66'); g.addColorStop(1, col + '00'); ctx.fillStyle = g; ctx.fillRect(x - 400, 40, 800, 680); }
    ctx.restore();
    ctx.textAlign = 'center';
    for (const [f, x, dir] of [[G.p, 300 - slide * 500, 1], [G.e, 980 + slide * 500, -1]]) {
      ctx.font = '950 italic 46px system-ui,sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
      ctx.strokeText(f.d.name, x, 120); ctx.fillText(f.d.name, x, 120);
      ctx.font = '800 italic 22px system-ui,sans-serif'; ctx.fillStyle = '#e6b96b'; ctx.fillText(`"${f.d.nick}" • ${f.d.ctry}`, x, 154);
      ctx.font = '600 15px system-ui,sans-serif'; ctx.fillStyle = '#b8c4d6'; ctx.fillText(f.d.style.toUpperCase(), x, 180);
    }
    const s = 1 + Math.max(0, 1 - t / .3) * 2;
    ctx.save(); ctx.translate(W / 2, 360); ctx.scale(s, s); ctx.font = '950 italic 120px system-ui,sans-serif'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 14; ctx.strokeStyle = '#1a0505'; ctx.strokeText('VS', 0, 0); const g = ctx.createLinearGradient(0, -60, 0, 60); g.addColorStop(0, '#fff2c2'); g.addColorStop(.5, '#ff4758'); g.addColorStop(1, '#7a0f18'); ctx.fillStyle = g; ctx.fillText('VS', 0, 0);
    ctx.restore();
    ctx.font = '700 16px system-ui,sans-serif'; ctx.fillStyle = '#a0acc2';
    ctx.fillText(`${opts.rounds} ROUND${opts.rounds > 1 ? 'S' : ''} DE ${opts.rtime} s • ${({ easy: 'FÁCIL', normal: 'NORMAL', hard: 'DIFÍCIL' })[opts.diff]}`, W / 2, 470);
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground();
    if (!G.p) { drawOverlay(); return; }
    renderFighter(G.p); renderFighter(G.e);
    worldTransform(ctx, 1);
    if (G.shake) ctx.translate(rand(-G.shake, G.shake), rand(-G.shake * .45, G.shake * .45));
    const base = ctx.getTransform();
    // quem ataca fica na frente
    const order = (G.e.act && !G.p.act) || (G.p.down && !G.e.down) ? [G.p, G.e] : [G.e, G.p];
    for (const f of order) { ctx.setTransform(base); compositeFighter(f); }
    ctx.setTransform(base);
    drawTrail(G.p); drawTrail(G.e);
    drawParticles();
    drawOverlay();
    if (G.mode === 'vs') drawVS();
  }

  /* =========================== HUD =========================== */
  const hudEls = {};
  function hud() {
    if (!G.p) return;
    for (const [f, s] of [[G.p, '1'], [G.e, '2']]) {
      const e = hudEls[s] || (hudEls[s] = { hp: $('hp' + s), tr: $('tr' + s), cap: $('cap' + s), st: $('st' + s), kd: $('kd' + s) });
      e.hp.style.width = f.hp + '%'; e.tr.style.width = f.trailHp + '%'; e.cap.style.width = (100 - f.cap) + '%'; e.st.style.width = f.st + '%';
      e.hp.className = 'hp' + (f.hp < 25 ? ' low' : f.hp < 50 ? ' mid' : '');
      const pips = '●'.repeat(Math.min(3, f.kdRound)) + '○'.repeat(Math.max(0, 3 - f.kdRound));
      if (e.kd.textContent !== pips) e.kd.textContent = pips;
    }
    const tt = Math.ceil(G.clock).toString().padStart(2, '0');
    if ($('time').textContent !== tt) $('time').textContent = tt;
    const rr = `ROUND ${G.round}/${opts.rounds}`;
    if ($('rnd').textContent !== rr) $('rnd').textContent = rr;
    const st = G.p.stats;
    $('hits').textContent = st.landed; $('acc').textContent = (st.thrown ? Math.round(st.landed / st.thrown * 100) : 0) + '%'; $('dodges').textContent = st.dodges; $('combo').textContent = G.p.maxCombo = Math.max(G.p.maxCombo || 0, G.p.combo);
  }

  /* =========================== FLUXO =========================== */
  function newFight() {
    const human = opts.mode === 'cpu' ? 'human' : 'cpu';
    G.p = makeFighter(opts.p1, 250, 1, human); G.e = makeFighter(opts.p2, 1030, -1, 'cpu');
    if (opts.p1 === opts.p2) G.e.ph += 2;
    G.round = 1; G.cards = [[], [], []]; G.judgeBias = [rand(-.06, .06), rand(-.06, .06), rand(-.06, .06)]; G.result = null; G.resultsShown = false;
    G.particles = []; G.texts = []; G.banners = []; G.kd = null; G.slow = 1; G.slowT = 0;
    $('pname').textContent = G.p.d.name; $('ename').textContent = G.e.d.name;
    $('psub').textContent = (opts.mode === 'cpu' ? 'JOGADOR' : 'CPU') + ' • ' + G.p.d.ctry; $('esub').textContent = 'CPU • ' + G.e.d.ctry;
    G.mode = 'vs'; G.timer = 0; G.cam.x = 640; G.cam.z = 1;
    hideAll(); ensureAudio(); excite(.5); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    for (const f of [G.p, G.e]) f.rs = newRoundStats();
  }
  function startRound() {
    const P = G.p, E = G.e;
    G.mode = 'intro'; G.timer = 0; G.clock = opts.rtime;
    for (const f of [P, E]) { f.kdRound = 0; f.rs = newRoundStats(); f.act = null; f.react = null; f.def = null; f.down = null; f.ai.plan = []; f.ai.delay = .8; }
    P.x = 300; E.x = 980; P.side = 1; E.side = -1;
    banner(`ROUND ${G.round}`, G.round === opts.rounds && opts.rounds > 1 ? 'ÚLTIMO ROUND' : '', '#ffe2a6', 1.5);
    $('status').textContent = `Round ${G.round}`;
  }

  function showBetween() {
    G.mode = 'between';
    const P = G.p, E = G.e;
    for (const f of [P, E]) { f.hp = Math.min(f.cap, f.hp + (f.cap - f.hp) * .55); f.cap = Math.min(100, f.cap + 4); f.st = 100; f.hurt *= .4; }
    const t = [0, 1, 2].map(totals);
    $('btitle').textContent = `FIM DO ROUND ${G.round}`;
    $('bcards').innerHTML = scoreTable();
    $('bstats').innerHTML = statsTable();
    $('between').hidden = false; $('arena').classList.add('menu');
    let n = 8; $('bnext').textContent = `PRÓXIMO ROUND (${n})`;
    clearInterval(G.betweenTimer);
    G.betweenTimer = setInterval(() => { if (G.mode !== 'between') return clearInterval(G.betweenTimer); n--; $('bnext').textContent = `PRÓXIMO ROUND (${n})`; if (n <= 0) nextRound(); }, 1000);
  }
  function nextRound() { clearInterval(G.betweenTimer); hideAll(); G.round++; startRound(); }

  function scoreTable() {
    const P = G.p, E = G.e;
    const rows = [0, 1, 2].map(j => { const [a, b] = totals(j); return `<tr><td>Juiz ${'ABC'[j]}</td>${G.cards[j].map(r => `<td>${r[0]}–${r[1]}</td>`).join('')}<td><b>${a}–${b}</b></td></tr>`; }).join('');
    return `<table class="cards"><thead><tr><th>${P.d.nick} × ${E.d.nick}</th>${G.cards[0].map((_, i) => `<th>R${i + 1}</th>`).join('')}<th>Total</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function statsTable() {
    const P = G.p, E = G.e, pct = s => s.thrown ? Math.round(s.landed / s.thrown * 100) + '%' : '0%';
    const row = (l, a, b) => `<tr><td>${a}</td><th>${l}</th><td>${b}</td></tr>`;
    return `<table class="fstats"><thead><tr><th>${P.d.name}</th><th></th><th>${E.d.name}</th></tr></thead><tbody>` +
      row('Golpes conectados', `${P.stats.landed}/${P.stats.thrown}`, `${E.stats.landed}/${E.stats.thrown}`) + row('Precisão', pct(P.stats), pct(E.stats)) +
      row('Golpes de força', P.stats.power, E.stats.power) + row('No corpo', P.stats.body, E.stats.body) + row('Contra-golpes', P.stats.counters, E.stats.counters) +
      row('Esquivas', P.stats.dodges, E.stats.dodges) + row('Knockdowns', P.stats.kd, E.stats.kd) + row('Dano causado', Math.round(P.stats.dmg), Math.round(E.stats.dmg)) + '</tbody></table>';
  }
  function showResults() {
    const R = G.result, P = G.p;
    G.mode = 'results';
    const youWin = R.w === P && P.ctrl === 'human', youLose = R.w && R.w !== P && P.ctrl === 'human';
    $('rtitle').textContent = R.w ? (P.ctrl === 'human' ? (youWin ? 'VITÓRIA!' : 'DERROTA') : `${R.w.d.name} VENCE`) : 'EMPATE';
    $('rtitle').className = youWin ? 'win' : youLose ? 'lose' : '';
    const t = R.method === 'KO' || R.method === 'TKO' ? ` no round ${R.round} (${Math.floor((opts.rtime - R.clock) / 60)}:${String(Math.floor((opts.rtime - R.clock) % 60)).padStart(2, '0')})` : '';
    $('rmethod').textContent = (R.w ? `${R.w.d.name} vence por ${R.method === 'KO' ? 'nocaute' : R.method === 'TKO' ? 'nocaute técnico' : R.method.toLowerCase()}` : 'Os juízes não apontaram vencedor') + t + '.';
    $('rcards').innerHTML = G.cards[0].length ? scoreTable() : '';
    $('rstats').innerHTML = statsTable();
    $('results').hidden = false; $('arena').classList.add('menu');
  }

  const OVERLAYS = ['title', 'select', 'between', 'results', 'pausebox'];
  function hideAll() { for (const id of OVERLAYS) $(id).hidden = true; $('arena').classList.remove('menu'); }
  function show(id) { hideAll(); $(id).hidden = false; if (id !== 'pausebox') $('arena').classList.add('menu'); syncAudio(); }
  function pauseToggle() {
    if (['fight', 'kd', 'intro', 'bell'].includes(G.mode)) { G.prev = G.mode; G.mode = 'pause'; keys.clear(); show('pausebox'); }
    else if (G.mode === 'pause') { G.mode = G.prev; hideAll(); }
  }

  /* =========================== SELEÇÃO =========================== */
  let selStage = 0, selHover = null;
  function buildSelect() {
    const grid = $('grid'); grid.innerHTML = '';
    for (const r of ROSTER) {
      const b = document.createElement('button'); b.className = 'card'; b.dataset.id = r.id; b.style.setProperty('--c', r.color);
      b.innerHTML = `<canvas width="150" height="170"></canvas><b>${r.name.split(' ').slice(-1)[0]}</b><small>${r.nick} • ${r.ctry}</small>`;
      b.onmouseenter = b.onfocus = () => { selHover = r.id; };
      b.onclick = () => choose(r.id);
      grid.append(b);
    }
    updateSelect();
  }
  function choose(id) {
    if (selStage === 0) { opts.p1 = id; selStage = 1; }
    else { opts.p2 = id; selStage = 2; }
    saveOpts(); updateSelect();
  }
  function updateSelect() {
    $('selstep').textContent = selStage === 0 ? (opts.mode === 'cpu' ? 'ESCOLHA SEU LUTADOR' : 'ESCOLHA O LUTADOR 1 (CPU)') : selStage === 1 ? 'ESCOLHA O ADVERSÁRIO' : 'TUDO PRONTO — LUTAR!';
    for (const b of document.querySelectorAll('.card')) { b.classList.toggle('p1', b.dataset.id === opts.p1 && selStage > 0); b.classList.toggle('p2', b.dataset.id === opts.p2 && selStage > 1); }
    $('go').disabled = selStage < 2;
    $('selp1').textContent = selStage > 0 ? byId(opts.p1).name : '—';
    $('selp2').textContent = selStage > 1 ? byId(opts.p2).name : '—';
  }
  function openSelect() { selStage = 0; selHover = opts.p1; show('select'); G.mode = 'select'; buildSelect(); $('diff').value = opts.diff; $('rounds').value = opts.rounds; $('rtime').value = opts.rtime; }

  // prévias animadas (cartões e plataforma giratória)
  const pv = { t: 0 };
  function drawPreview(c, d, t, scale, turntable) {
    const w = c.canvas.width, h = c.canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h * .92, 4, w / 2, h * .92, w * .6); g.addColorStop(0, d.color + '88'); g.addColorStop(1, d.color + '00');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(w / 2, h * .93, w * .3, h * .03, 0, 0, Math.PI * 2); c.fill();
    c.translate(w / 2, h * .93);
    const set = turntable ? sprites[d.id + 'turn'] : sprites[d.id];
    const idx = turntable ? Math.floor(t * 2.4) % 8 : (Math.sin(t * 7) > .2 ? 1 : 0);
    const fr = set[idx]; if (!ready(fr.img)) return;
    const s = scale * d.scale * (turntable ? .86 : 1), nat = turntable ? 1 : d.native;
    c.scale(s * nat * (d.sx || 1), s); c.drawImage(fr.img, -fr.ax, -fr.base, fr.w, fr.h);
  }
  function previewLoop(dt) {
    if (G.mode !== 'select') return;
    pv.t += dt;
    document.querySelectorAll('.card').forEach((b, i) => { const d = byId(b.dataset.id); drawPreview(b.firstChild.getContext('2d'), d, pv.t + i, .46, false); });
    const id = selHover || opts.p1, d = byId(id);
    drawPreview($('big').getContext('2d'), d, pv.t, 1.12, true);
    if ($('bigname').dataset.id !== id) {
      $('bigname').dataset.id = id;
      $('bigname').textContent = d.name; $('bignick').textContent = `"${d.nick}" • ${d.ctry} • ${d.style}`; $('bigbio').textContent = d.bio;
      $('bigstats').innerHTML = [['Força', 'power'], ['Velocidade', 'speed'], ['Alcance', 'reach'], ['Queixo', 'chin'], ['Fôlego', 'stamina'], ['Defesa', 'defense']].map(([l, k]) => `<div><span>${l}</span><i><b style="width:${Math.round(d.stats[k] * 100)}%"></b></i></div>`).join('');
    }
  }

  /* =========================== ENTRADA =========================== */
  const norm = k => k.length === 1 ? k.toLowerCase() : k;
  function keyPress(k) {
    if (G.kd && PUNCH_KEYS.includes(k)) mashPress();
    if (PUNCH_KEYS.includes(k)) pressBuf.push({ k, t: G.t });
  }
  function keyDown(k) {
    if (k === 'p' || k === 'Escape') { pauseToggle(); return; }
    if (k === 'r' && ['fight', 'kd', 'pause', 'bell', 'results', 'intro'].includes(G.mode)) { newFight(); return; }
    if (k === 'Enter') { if (G.mode === 'title') openSelect(); else if (G.mode === 'select' && selStage >= 2) newFight(); else if (G.mode === 'between') nextRound(); else if (G.mode === 'results') newFight(); return; }
    if (k === ' ' && !keys.has(' ')) { const f = G.p; if (f) f.guardT = 0; }
    keys.add(k); keyPress(k);
    document.querySelectorAll(`[data-key="${CSS.escape(k)}"]`).forEach(b => b.classList.add('pressed'));
  }
  function keyUp(k) { keys.delete(k); document.querySelectorAll(`[data-key="${CSS.escape(k)}"]`).forEach(b => b.classList.remove('pressed')); }
  const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' ', 'Shift', 'a', 's', 'd', 'f', 'w', 'p', 'r', 'Enter', 'Escape'];
  addEventListener('keydown', ev => { const k = norm(ev.key), tag = ev.target.tagName; if (!GAME_KEYS.includes(k) || tag === 'SELECT' || tag === 'INPUT') return; const inMenu = ['title', 'select', 'between', 'results'].includes(G.mode) || G.mode === 'pause'; if (tag === 'BUTTON' && inMenu && (k === 'Enter' || k === ' ')) return; ev.preventDefault(); if (tag === 'BUTTON') ev.target.blur(); if (!ev.repeat) keyDown(k); });
  addEventListener('keyup', ev => keyUp(norm(ev.key)));
  addEventListener('blur', () => { keys.clear(); document.querySelectorAll('.pressed').forEach(b => b.classList.remove('pressed')); });
  document.querySelectorAll('[data-key]').forEach(b => {
    b.onpointerdown = ev => { ev.preventDefault(); b.setPointerCapture(ev.pointerId); keyDown(b.dataset.key); };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => keyUp(b.dataset.key);
  });

  $('play').onclick = () => { opts.mode = 'cpu'; openSelect(); };
  $('watch').onclick = () => { opts.mode = 'watch'; openSelect(); };
  $('random').onclick = () => { opts.p1 = selStage === 0 ? pick(ROSTER).id : opts.p1; opts.p2 = pick(ROSTER.filter(r => r.id !== opts.p1)).id; selStage = 2; saveOpts(); updateSelect(); };
  $('back').onclick = () => { if (selStage > 0) { selStage--; updateSelect(); } else { show('title'); G.mode = 'title'; } };
  $('go').onclick = () => { opts.diff = $('diff').value; opts.rounds = +$('rounds').value; opts.rtime = +$('rtime').value; saveOpts(); newFight(); };
  $('bnext').onclick = nextRound;
  $('again').onclick = newFight;
  $('change').onclick = openSelect;
  $('resume').onclick = pauseToggle;
  $('quit').onclick = () => { G.mode = 'title'; G.p = null; show('title'); };
  $('pause').onclick = pauseToggle;
  $('mute').onclick = () => { opts.muted = !opts.muted; saveOpts(); $('mute').textContent = opts.muted ? 'Som: desligado' : 'Som: ligado'; if (!opts.muted) ensureAudio(); syncAudio(); };
  $('mute').textContent = opts.muted ? 'Som: desligado' : 'Som: ligado';
  $('full').onclick = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else $('arena').requestFullscreen?.().catch(() => { }); };
  let galleryLoaded = false;
  $('galdet').addEventListener('toggle', () => { if (galleryLoaded) return; galleryLoaded = true; for (const a of SP.gallery) { const f = document.createElement('figure'), i = new Image(), cap = document.createElement('figcaption'); i.loading = 'lazy'; i.src = BASE + a.src; i.alt = a.title; cap.textContent = a.title; f.append(i, cap); $('gallery').append(f); } });

  /* =========================== LAÇO =========================== */
  let last = 0, audioTick = 0;
  function frame(t) {
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
    if (!G.manual) { pollPad(); step(dt); previewLoop(dt); draw(); hud(); }
    audioTick += dt; if (audioTick > .3) { audioTick = 0; syncAudio(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  show('title');

  // ganchos de teste (QA automatizado)
  window.__rr = {
    G, opts, ROSTER, keys,
    start(p1, p2, o = {}) { Object.assign(opts, { p1, p2 }, o); newFight(); },
    step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { step(dt); } draw(); hud(); },
    tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); },
    press: keyDown, release: keyUp, punch: (who, k, alt, body) => punch(who === 'e' ? G.e : G.p, k, alt, body),
    knockdown: who => knockdown(who === 'e' ? G.e : G.p, who === 'e' ? G.p : G.e),
    draw, openSelect, previewLoop, endRound,
  };
})();
