"""QA do Ring Rivals em Chrome headless (CDP).

Uso:  python scripts/ring_rivals/qa.py <pasta_saida> [cenario ...]

Sobe um servidor local só em 127.0.0.1, abre ring_rivals.html num Chrome isolado,
desliga o laço automático (__rr.G.manual = true) e avança o jogo quadro a quadro
pelos ganchos de teste (__rr.step), salvando capturas PNG e as exceções de JS.
Requer websocket-client.
"""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import base64, json, os, subprocess, sys, tempfile, threading, time, urllib.request
import websocket

ROOT = Path(__file__).resolve().parents[2]
CHROME = Path(os.environ.get('PROGRAMFILES', 'C:/Program Files')) / 'Google/Chrome/Application/chrome.exe'


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class CDP:
    def __init__(self, url):
        self.ws = websocket.create_connection(url, timeout=60, suppress_origin=True)
        self.n = 0
        self.errors = []

    def call(self, method, **params):
        self.n += 1
        rid = self.n
        self.ws.send(json.dumps({'id': rid, 'method': method, 'params': params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get('method') == 'Runtime.exceptionThrown':
                d = msg['params']['exceptionDetails']
                self.errors.append(d.get('exception', {}).get('description') or d.get('text'))
            if msg.get('method') == 'Runtime.consoleAPICalled' and msg['params']['type'] == 'error':
                self.errors.append(' '.join(str(a.get('value', a.get('description'))) for a in msg['params']['args']))
            if msg.get('id') == rid:
                if 'error' in msg:
                    raise RuntimeError(msg['error'])
                return msg.get('result', {})

    def js(self, expr):
        r = self.call('Runtime.evaluate', expression=expr, returnByValue=True, awaitPromise=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(r['exceptionDetails'].get('exception', {}).get('description') or r['exceptionDetails'])
        return r.get('result', {}).get('value')

    def shot(self, path):
        r = self.call('Page.captureScreenshot', format='png')
        Path(path).write_bytes(base64.b64decode(r['data']))


SCEN = {
    'menu': [
        ('wait', 1.5), ('shot', 'title'),
        ('js', '__rr.G.manual=true; __rr.openSelect(); for(let i=0;i<30;i++) __rr.previewLoop(1/30); __rr.draw();'), ('shot', 'select'),
    ],
    'fight': [
        ('js', "__rr.G.manual=true; __rr.start('tyson','bastos',{mode:'cpu',rounds:3,rtime:60});"),
        ('js', '__rr.step(40)'), ('shot', 'vs'),
        ('js', '__rr.step(300)'), ('shot', 'intro_done'),
        ('js', "__rr.G.p.x=560; __rr.G.e.x=760; __rr.G.e.ai.delay=9; __rr.punch('p','f'); __rr.step(11)"), ('shot', 'tyson_swing'),
        ('js', '__rr.step(40)'),
        ('js', "__rr.G.e.react=null; __rr.G.e.ai.delay=9; __rr.G.e.ai.plan=[]; __rr.punch('e','d'); __rr.step(9)"), ('shot', 'bastos_hook_mid'),
        ('js', '__rr.step(5)'), ('shot', 'bastos_hook_impact'),
        ('js', "__rr.step(30); __rr.G.e.react=null; __rr.punch('e','f'); __rr.step(9)"), ('shot', 'bastos_swing_wind'),
        ('js', "__rr.step(40); __rr.G.e.react=null; __rr.punch('e','w'); __rr.step(14)"), ('shot', 'bastos_upper'),
        ('js', "__rr.step(40); __rr.knockdown('e'); __rr.step(30)"), ('shot', 'kd_fall'),
        ('js', '__rr.step(150)'), ('shot', 'kd_count'),
    ],
    'cpuxcpu': [
        ('js', "__rr.G.manual=true; __rr.start('mensah','cole',{mode:'watch',rounds:1,rtime:45,diff:'hard'});"),
        ('js', '__rr.step(420)'), ('shot', 'a'),
        ('js', '__rr.step(240)'), ('shot', 'b'),
        ('js', '__rr.step(600)'), ('shot', 'c'),
        ('js', 'JSON.stringify({p:__rr.G.p.stats,e:__rr.G.e.stats,hp:[__rr.G.p.hp,__rr.G.e.hp],mode:__rr.G.mode})'),
    ],
    'full': [
        ('js', "__rr.G.manual=true; __rr.start('tanaka','nowak',{mode:'watch',rounds:1,rtime:45,diff:'normal'});"),
        ('js', '__rr.step(3600)'), ('js', 'JSON.stringify({mode:__rr.G.mode,res:__rr.G.result&&__rr.G.result.method,p:__rr.G.p.stats,e:__rr.G.e.stats})'),
        ('js', 'for(let i=0;i<40 && __rr.G.mode!=="results";i++) __rr.step(120); __rr.G.mode'), ('shot', 'results'),
    ],
    'balance': [
        ('js', '''__rr.G.manual=true; const ids=__rr.ROSTER.map(r=>r.id), out=[];
for(let n=0;n<8;n++){ const a=ids[n%8], b=ids[(n*3+1)%8]===a?ids[(n+2)%8]:ids[(n*3+1)%8];
  __rr.start(a,b,{mode:'watch',rounds:3,rtime:60,diff:'normal'});
  let guard=0; while(__rr.G.mode!=='results' && guard++<400){ if(__rr.G.mode==='between') __rr.G.mode='bell', __rr.G.timer=99, document.getElementById('bnext').click(); __rr.step(60); }
  const R=__rr.G.result; out.push(`${a} x ${b}: ${R?R.method:'?'} r${R?R.round:'?'} kd ${__rr.G.p.stats.kd}-${__rr.G.e.stats.kd} acc ${Math.round(__rr.G.p.stats.landed/__rr.G.p.stats.thrown*100)}/${Math.round(__rr.G.e.stats.landed/__rr.G.e.stats.thrown*100)} corpo ${__rr.G.p.stats.body+__rr.G.e.stats.body}`); }
out.join(' | ')'''),
    ],
    'mobile': [
        ('size', (504, 900)), ('wait', .5), ('js', '__rr.G.manual=true; __rr.openSelect(); for(let i=0;i<20;i++) __rr.previewLoop(1/30); 1'), ('shot', 'select'),
        ('js', "__rr.start('reyes','tyson',{mode:'cpu'}); __rr.step(420); 1"), ('shot', 'fight'),
        ('size', (900, 420)), ('wait', .3), ('js', '__rr.step(30);1'), ('shot', 'landscape'),
        ('size', (1366, 1000)),
    ],
    'closeup': [
        ('js', "__rr.G.manual=true; __rr.start('tyson','nowak',{mode:'cpu'}); __rr.step(330); __rr.G.p.x=560; __rr.G.e.x=750; __rr.G.e.ai.delay=99; __rr.G.e.def=null; 1"),
        ('js', "__rr.punch('p','f'); __rr.step(18)"), ('shot', 'swing_impact'),
        ('js', "__rr.step(40); __rr.G.e.react=null; __rr.G.p.react=null; __rr.punch('p','w'); __rr.step(16)"), ('shot', 'upper'),
        ('js', "__rr.step(40); __rr.G.p.react=null; __rr.G.e.react=null; __rr.G.e.ai.delay=0; __rr.punch('e','d'); __rr.step(13)"), ('shot', 'nowak_hook'),
        ('js', "__rr.step(60); __rr.knockdown('e'); __rr.step(26)"), ('shot', 'fall'),
    ],
    'difficulty': [
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('easy')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('easy')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('easy')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('hard')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('hard')'''),
    ],
    'normal6': [
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
        ('js', '''__rr.G.manual=true; (function(diff){
  const ids=__rr.ROSTER.map(r=>r.id); const a=ids[Math.floor(Math.random()*8)]; let b=ids[Math.floor(Math.random()*8)]; if(b===a) b=ids[(ids.indexOf(a)+1)%8];
  __rr.start(a,b,{mode:'cpu',rounds:3,rtime:60,diff});
  let held=[], maxC=0, n=0;
  while(__rr.G.mode!=='results' && n++<20000){
    if(__rr.G.mode==='between'){ document.getElementById('bnext').click(); }
    if(n%12===0){ held.forEach(k=>__rr.release(k)); held=[];
      const G=__rr.G, gap=Math.abs(G.e.x-G.p.x), r=Math.random();
      if(G.kd && G.kd.v===G.p){ __rr.press('a'); held.push('a'); }
      else if(gap>215){ __rr.press('ArrowRight'); held.push('ArrowRight'); }
      else if(r<.55){ const k='aasdwf'[Math.floor(Math.random()*6)]; __rr.press(k); held.push(k); }
      else if(r<.7){ __rr.press(' '); held.push(' '); } else if(r<.8){ __rr.press('ArrowDown'); held.push('ArrowDown'); } }
    __rr.tick(1); maxC=Math.max(maxC,__rr.G.e.combo);
  }
  held.forEach(k=>__rr.release(k));
  const R=__rr.G.result, P=__rr.G.p.stats, E=__rr.G.e.stats;
  return `${diff} ${a}(bot) x ${b}: ${R?(R.w===__rr.G.p?'BOT VENCE':R.w?'CPU VENCE':'EMPATE')+' '+R.method:'?'} | bot ${P.landed}/${P.thrown} kd${P.kd} | cpu ${E.landed}/${E.thrown} kd${E.kd} | maior combo cpu ${maxC}`;
})('normal')'''),
    ],
    'impact': [
        ('js', "__rr.G.manual=true; __rr.start('cole','mensah',{mode:'cpu'}); __rr.step(330); __rr.G.p.x=560; __rr.G.e.x=730; __rr.G.e.ai.delay=99; __rr.G.e.def=null; __rr.G.e.act=null; 1"),
        ('js', "__rr.punch('p','s'); let n=0; while(!__rr.G.p.act.done && n++<60) __rr.step(1); __rr.step(1); n"), ('shot', 'hit1'),
        ('js', "__rr.step(3); 1"), ('shot', 'hit2'),
        ('js', "__rr.step(30); __rr.G.e.hp=2; __rr.G.e.react=null; __rr.G.p.react=null; __rr.punch('p','f'); let m=0; while(__rr.G.p.act && !__rr.G.p.act.done && m++<90) __rr.step(1); __rr.step(14); __rr.G.mode"), ('shot', 'kd1'),
        ('js', "__rr.step(16); 1"), ('shot', 'kd2'),
    ],
    'perf': [
        ('js', "__rr.G.manual=true; __rr.start('holyfield','reyes',{mode:'watch',rounds:1,rtime:60});__rr.step(300);"),
        ('js', 'let t0=performance.now(); for(let i=0;i<120;i++) __rr.step(1); (performance.now()-t0)/120'),
        ('shot', 'perf'),
    ],
    'human': [
        ('js', "__rr.G.manual=false; document.getElementById('play').click(); 1"), ('wait', .5),
        ('js', "document.querySelector('.card[data-id=cole]').click(); document.querySelector('.card[data-id=tyson]').click(); document.getElementById('diff').value='easy'; document.getElementById('go').click(); __rr.G.mode"),
        ('wait', 4.5), ('js', "__rr.G.mode"),
        ('js', "__rr.G.p.x=560; __rr.G.e.x=720; __rr.press('a'); setTimeout(()=>__rr.release('a'),80); 1"), ('wait', .25),
        ('js', "__rr.press('ArrowDown'); __rr.press('d'); setTimeout(()=>{__rr.release('d');__rr.release('ArrowDown')},120); 1"), ('wait', .2), ('shot', 'body_hook'),
        ('js', "__rr.knockdown('p'); 1"), ('wait', 2.2),
        ('js', "let n=0; const iv=setInterval(()=>{__rr.press('s');__rr.release('s'); if(++n>60) clearInterval(iv)},40); 1"), ('wait', 1.0), ('shot', 'mash'),
        ('wait', 4.0), ('js', "JSON.stringify({mode:__rr.G.mode, down:!!__rr.G.p.down, hp:__rr.G.p.hp|0, mash:__rr.G.p.mash})"),
        ('js', "__rr.press('p'); __rr.release('p'); __rr.G.mode"), ('shot', 'pause'),
    ],
}


def main():
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    names = sys.argv[2:] or list(SCEN)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    port = server.server_port
    profile = tempfile.mkdtemp(prefix='rr-chrome-')
    proc = subprocess.Popen([str(CHROME), '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run',
                             '--disable-extensions', '--window-size=1366,1000', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    try:
        pf = Path(profile) / 'DevToolsActivePort'
        for _ in range(200):
            if pf.exists():
                break
            time.sleep(.1)
        dport = int(pf.read_text().splitlines()[0])
        tg = json.load(urllib.request.urlopen(f'http://127.0.0.1:{dport}/json'))
        cdp = CDP(next(t['webSocketDebuggerUrl'] for t in tg if t['type'] == 'page'))
        cdp.call('Page.enable'); cdp.call('Runtime.enable')
        cdp.call('Emulation.setDeviceMetricsOverride', width=1366, height=1000, deviceScaleFactor=1, mobile=False)
        for name in names:
            cdp.call('Page.navigate', url=f'http://127.0.0.1:{port}/ring_rivals.html')
            time.sleep(2.0)
            cdp.js('new Promise(r=>{const ok=()=>[...document.images].every(i=>i.complete);(function w(){ok()?r(1):setTimeout(w,50)})()})')
            for op, arg in SCEN[name]:
                if op == 'size':
                    cdp.call('Emulation.setDeviceMetricsOverride', width=arg[0], height=arg[1], deviceScaleFactor=1, mobile=arg[0] < 900)
                elif op == 'wait':
                    time.sleep(arg)
                elif op == 'js':
                    v = cdp.js(arg)
                    if v is not None:
                        print(name, '->', str(v)[:600])
                elif op == 'shot':
                    cdp.js("document.getElementById('arena').scrollIntoView({block:'start'})")
                    cdp.shot(out / f'{name}_{arg}.png')
            print(name, 'erros JS:', cdp.errors or 'nenhum')
            cdp.errors = []
    finally:
        proc.terminate()
        server.shutdown()


if __name__ == '__main__':
    main()
