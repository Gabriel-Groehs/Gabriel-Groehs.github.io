/* =====================================================================
   Remapeamento de cores para fundo escuro.
   Neutros claros viram superfícies escuras (tom marinho), neutros escuros
   viram texto claro; tintas muito claras viram versões escuras da mesma cor;
   cores saturadas de média luminância (as cores dos passos) ficam iguais.
   Aplica-se a: atributos fill/stroke/stop-color/flood-color e estilos inline
   de SVG dentro de um escopo, e a fillStyle/strokeStyle/shadowColor/addColorStop
   de canvas (os gráficos desenhados pelos motores dos atlas).
   ===================================================================== */
(function(){
'use strict';
const DM = window.DARKMAP = {};
const cache = new Map();
const NAMED = {white:[255,255,255], black:[0,0,0], gray:[128,128,128], grey:[128,128,128], silver:[192,192,192], whitesmoke:[245,245,245], gainsboro:[220,220,220], lightgray:[211,211,211], lightgrey:[211,211,211], darkgray:[169,169,169], dimgray:[105,105,105], snow:[255,250,250], ivory:[255,255,240], ghostwhite:[248,248,255], aliceblue:[240,248,255], navy:[0,0,128]};
function parse(c){
  c = c.trim().toLowerCase();
  let m;
  if ((m = /^#([0-9a-f]{3,8})$/.exec(c))){
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
    const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
    const a = h.length === 8 ? parseInt(h.slice(6,8),16)/255 : 1;
    return [r,g,b,a];
  }
  if ((m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(c))){
    let a = m[4] == null ? 1 : (m[4].endsWith('%') ? parseFloat(m[4])/100 : parseFloat(m[4]));
    return [+m[1], +m[2], +m[3], a];
  }
  if (NAMED[c]) return [...NAMED[c], 1];
  return null;
}
function rgb2hsl(r,g,b){
  r/=255; g/=255; b/=255;
  const mx = Math.max(r,g,b), mn = Math.min(r,g,b), l = (mx+mn)/2;
  let h = 0, s = 0;
  if (mx !== mn){
    const d = mx - mn; s = l > .5 ? d/(2-mx-mn) : d/(mx+mn);
    h = mx === r ? (g-b)/d + (g < b ? 6 : 0) : mx === g ? (b-r)/d + 2 : (r-g)/d + 4; h *= 60;
  }
  return [h, s, l];
}
function hsl2rgb(h,s,l){
  h = ((h%360)+360)%360/360;
  if (s === 0) return [l,l,l].map(v => Math.round(v*255));
  const q = l < .5 ? l*(1+s) : l+s-l*s, p = 2*l-q;
  const f = t => { t = (t+1)%1; return t < 1/6 ? p+(q-p)*6*t : t < .5 ? q : t < 2/3 ? p+(q-p)*(2/3-t)*6 : p; };
  return [f(h+1/3), f(h), f(h-1/3)].map(v => Math.round(v*255));
}
const out = (rgb, a) => a >= 1 ? '#' + rgb.map(v => v.toString(16).padStart(2,'0')).join('') : `rgba(${rgb.join(',')},${+a.toFixed(3)})`;
DM.color = function(c){
  if (typeof c !== 'string') return c;
  if (cache.has(c)) return cache.get(c);
  const p = parse(c);
  let res = c;
  if (p){
    const [r,g,b,a] = p, [h,s,l] = rgb2hsl(r,g,b);
    if (s < .2 || (s < .35 && (l > .8 || l < .2))){
      const L = .06 + (1 - l) * .88;
      res = out(hsl2rgb(214, .16 + Math.min(s,.2)*.5, L), a);
    } else if (l > .84){
      res = out(hsl2rgb(h, Math.min(1, s*.55), .07 + (1-l)*.55), a);
    } else if (l < .3){
      res = out(hsl2rgb(h, s, 1 - l*1.05), a);
    }
  }
  cache.set(c, res);
  return res;
};
/* troca cores dentro de strings de estilo/atributo (preserva --bc e var(...)) */
DM.str = function(v){
  if (typeof v !== 'string') return v;
  return v.replace(/(--[\w-]+\s*:\s*)?(#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b)/g, (all, decl, col) => decl ? all : DM.color(col));
};
const ATTRS = ['fill','stroke','stop-color','flood-color','lighting-color','color'];
const done = new WeakSet();
DM.tree = function(root){
  if (!root) return;
  const els = root.querySelectorAll('*');
  for (const el of els){
    if (done.has(el)) continue;
    done.add(el);
    for (const a of ATTRS){ const v = el.getAttribute(a); if (v && !/^url\(|^none$|^currentcolor$|var\(/i.test(v)) el.setAttribute(a, DM.color(v)); }
    const st = el.getAttribute('style'); if (st && /#|rgb|white|black/i.test(st)) el.setAttribute('style', DM.str(st));
  }
};
/* atributos definidos depois (animações dos modelos) dentro de escopos marcados */
DM.scopes = [];
const sa = Element.prototype.setAttribute;
Element.prototype.setAttribute = function(n, v){
  if (DM.scopes.length && this instanceof SVGElement && (ATTRS.includes(n) || n === 'style') && typeof v === 'string' && DM.scopes.some(s => s.contains(this))){
    done.add(this);
    v = n === 'style' ? DM.str(v) : (/^url\(|^none$|var\(/i.test(v) ? v : DM.color(v));
  }
  return sa.call(this, n, v);
};
/* estilos inline via el.style.fill = ... */
const desc = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'setProperty');
const sp = CSSStyleDeclaration.prototype.setProperty;
CSSStyleDeclaration.prototype.setProperty = function(n, v, pr){
  if (DM.canvasOn && typeof v === 'string' && /^(fill|stroke|stop-color|color|background|background-color)$/.test(n)) v = DM.str(v);
  return sp.call(this, n, v, pr);
};
/* canvas */
DM.canvas = function(){
  if (DM.canvasOn) return; DM.canvasOn = true;
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillStyle','strokeStyle','shadowColor']){
    const d = Object.getOwnPropertyDescriptor(P, k);
    Object.defineProperty(P, k, {configurable:true, get(){ return d.get.call(this); }, set(v){ d.set.call(this, typeof v === 'string' ? DM.color(v) : v); }});
  }
  const acs = CanvasGradient.prototype.addColorStop;
  CanvasGradient.prototype.addColorStop = function(o, c){ return acs.call(this, o, DM.color(c)); };
};
})();
