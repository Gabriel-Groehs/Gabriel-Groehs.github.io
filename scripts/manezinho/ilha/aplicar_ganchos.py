"""Liga o motor da ilha real (assets/manezinho/ilha-motor.js) ao bundle manezinhogta.html.

Uso: python scripts/manezinho/ilha/aplicar_ganchos.py
Idempotente: cada troca exige exatamente uma ocorrência, ou que já esteja aplicada.
Todos os ganchos dependem de window.MTAIlha, que só existe com ?ilha.
"""
import re
from pathlib import Path

ALVO = Path(__file__).resolve().parents[3] / 'manezinhogta.html'

TROCAS = [
    # tela de entrada: escolhe o jogo antes de baixar o resto
    ('<title>Manezinho TA</title>\n', '<title>Manezinho TA</title>\n<script src="assets/manezinho/entrada.js?v=0"></script>\n'),
    # faixa e calçada acompanham o eixo real da rua em curva
    ('function oB(i,A,e,t){if(A>0)', 'function oB(i,A,e,t){if(i.eixo)return window.MTAIlha.faixa(i,A,e,t);if(A>0)'),
    ('let t=A.e,s=l=>({x:t.a.x', 'let t=A.e,s=l=>t.eixo?window.MTAIlha.faixa(t,1,l,A.off):({x:t.a.x'),
    ('g=w.a.z+w.dz*B+w.dx*E,I=Math.hypot(D-A,g-e);', 'g=w.a.z+w.dz*B+w.dx*E;if(w.eixo){let q=window.MTAIlha.faixa(w,1,B,E);D=q.x,g=q.z}let I=Math.hypot(D-A,g-e);'),
    # viagem rápida: o ladrilho pode ser solto antes de o material dele terminar de compilar
    ('rA.get(Ae).currentProgram.isReady()&&fA.delete(Ae)', '(!rA.get(Ae).currentProgram||rA.get(Ae).currentProgram.isReady())&&fA.delete(Ae)'),
    # carregamento só com ?ilha (as versões ?v= são atualizadas pelo bump)
    ('<script>\n/*! Manezinho TA (c) 2026',
     '<script>\nif (new URLSearchParams(location.search).has("ilha")) document.write(\'<script src="assets/manezinho/ilha/grafo.js?v=0"><\\/script><script src="assets/manezinho/ilha-visual.js?v=0"><\\/script><script src="assets/manezinho/ilha-motor.js?v=0"><\\/script>\');\n</script>\n<script>\n/*! Manezinho TA (c) 2026'),
    # relevo e máscara de rua
    ('function Qa(i,A,e){let t=', 'function Qa(i,A,e){if(A>1e4&&window.MTAIlha)return i===gi?window.MTAIlha.height(A,e):window.MTAIlha.road(A,e);let t='),
    ('function visualTerrainHeight(x,z){\n', 'function visualTerrainHeight(x,z){\n  if(x>1e4&&window.MTAIlha)return window.MTAIlha.height(x,z);\n'),
    # limites do mundo
    ('function hi(i,A,e=60){return ', 'function hi(i,A,e=60){return i>1e4&&window.MTAIlha?window.MTAIlha.inside(i,A,e):'),
    # ruas vizinhas (trânsito, pedestres, polícia, nome da rua)
    ('function en(i,A){let e=', 'function en(i,A){if(i>1e4&&window.MTAIlha)return window.MTAIlha.near(i,A);let e='),
    ('spawnFleeing(A,e,t){let s=null,n=1e9;for(let M of nt){', 'spawnFleeing(A,e,t){let s=null,n=1e9;for(let M of A>1e4?en(A,e):nt){'),
    # mão única: só existe nos trechos da ilha
    ('extendPath(A){let e=0;for(;A.path.length<10&&e++<4;){let t=A.e,s=A.dir,n=7,', 'extendPath(A){let e=0;for(;A.path.length<10&&e++<4;){let t=A.e,s=A.dir,n=7,mao=E=>!E.oneway||(E.a===(s>0?t.b:t.a)?1:-1)===E.oneway,'),
    ('M=w.edges.filter(E=>E!==t&&(!A.military||this.militaryRoad(E)))', 'M=w.edges.filter(E=>E!==t&&mao(E)&&(!A.military||this.militaryRoad(E)))'),
    ('M=o.length&&w<20?Sa(o,this.rng()):o8(this.rng()),r=this.rng()<.5?1:-1,', 'M=o.length&&w<20?Sa(o,this.rng()):o8(this.rng()),r=M.oneway||(this.rng()<.5?1:-1),'),
    # nome do lugar
    ('{let v=window.MTAV2?.zone(i,A,e)??', '{let v=window.MTAIlha?.zone(i,A)??window.MTAV2?.zone(i,A,e)??'),
    # radar
    ('t.drawImage(this.mapCanvas,-r,-B)', '(A.px>1e4&&window.MTAIlha?window.MTAIlha.radar(t,A.px,A.pz,tn):t.drawImage(this.mapCanvas,-r,-B))'),
    # quadro
    ('function VB(){\n', 'function VB(){\n  window.MTAIlha?.frame();\n'),
    # ---- L04: com ?ilha o mapa antigo não é montado (ilha-mundo.js assume o papel dele)
    # relevo antigo: plano, sem o cálculo de 3 s
    ('i&&i(.1);for(let t of hc)t((s,n)=>ac(s,n,!1));',
     'i&&i(.1);if(window.MTAIlhaMundo){gi.fill(2);for(let t of hc)t(()=>2);Cx();for(let t of ga)t.h??=2;for(let t in xi)xi[t].h=2;for(let t of nt)t.prof=new Float32Array([2,2]),t.profN=1;for(let t of Ia)t.base=2,pe({name:"ramp",cx:t.x,cz:t.z,ang:t.ang,hl:t.len/2,hw:t.w/2,ramp:!0,h:s=>2+(s+1)/2*t.rise});return}for(let t of hc)t((s,n)=>ac(s,n,!1));'),
    ('{terrainStep:Nt.terrainStep}', '{terrainStep:window.MTAIlhaMundo?64:Nt.terrainStep}'),
    # o que a abertura criou para o mapa antigo fica anotado e sai de cena em abrir()
    ('ai=new qr(24),ae.col=ai,', 'ai=new qr(24),ae.col=ai,window.MTAIlhaMundo?.marcar(Se),'),
    ('ls(.8),await Qs(),WA=new rB,', 'ls(.8),await Qs(),window.MTAIlhaMundo?.fechar(Se),WA=new rB,'),
    ('ae.placeBlips=[],ae.architecture=', 'ae.placeBlips=[],window.MTAIlhaMundo?.marcar(Se),ae.architecture='),
    ('ae.locations=mountLocations(),', 'ae.locations=mountLocations(),window.MTAIlhaMundo?.fechar(Se),'),
    ('Bh(0,!0),it=new', 'window.MTAIlhaMundo||Bh(0,!0),it=new'),
    ('await MTAPrecompile(Se,xe);mtaWatchAdds()', 'window.MTAIlhaMundo&&await window.MTAIlhaMundo.abrir({cena:Se,corte:Nr,vagas:_M,mundo:ae,predios:As,estacionar:()=>Bh(0,!0)});await MTAPrecompile(Se,xe);mtaWatchAdds()'),
    # ponto de partida, posição salva e boas-vindas
    ('let i=12.4,A=12;J.pos.set(', 'let i=window.MTAIlhaMundo?.inicio.x??12.4,A=window.MTAIlhaMundo?.inicio.z??12;J.pos.set('),
    ('const saved=i&&UA.pos,', 'const saved=!window.MTAIlhaMundo&&i&&UA.pos,'),
    ('district=window.MTACentroIntegrado?.start;', 'district=window.MTAIlhaMundo?.inicio??window.MTACentroIntegrado?.start;'),
    ('district?setTimeout(()=>WA.msg("O <b>Cruze</b>', 'window.MTAIlhaMundo?setTimeout(()=>WA.msg(window.MTAIlhaMundo.ola(A),7),900):district?setTimeout(()=>WA.msg("O <b>Cruze</b>'),
    ('if(ae?.locations?.racing||', 'if(window.MTAIlhaMundo||ae?.locations?.racing||'),
    ('let A=!!(UA.pos&&hi(', 'let A=!window.MTAIlhaMundo&&!!(UA.pos&&hi('),
    ('UA.wp&&WA.setWaypoint(UA.wp)', 'UA.wp&&UA.wp.x>1e4===!!window.MTAIlhaMundo&&WA.setWaypoint(UA.wp)'),
    ('t=Ve.xm,s=0;xe.position.set(t+Math.cos(e)*190,34+', 't=window.MTAIlha?.foco.x??Ve.xm,s=window.MTAIlha?.foco.z??0;xe.position.set(t+Math.cos(e)*190,(window.MTAIlha?92:34)+'),
    # a vida de rua (corredores, cães, bombeiros, SAMU) procura calçadas em EDGES
    ('EDGES:nt,', 'get EDGES(){return window.MTAIlha&&J.pos.x>1e4?window.MTAIlha.near(J.pos.x,J.pos.z):nt},vehicle:i=>Qo[i],'),
    # polícia: cruzamento mais próximo na ilha
    ('function Yg(i,A){let e=null,', 'function Yg(i,A){if(i>1e4&&window.MTAIlhaMundo)return window.MTAIlhaMundo.cruzamento(i,A);let e=null,'),
    # mapa grande, GPS e viagens
    ('buildMap(){', 'buildMap(){if(window.MTAIlhaMundo)return window.MTAIlhaMundo.mapa(this,(a,b,c,d)=>{Io=a;OM=b;Ps=c;jg=d});'),
    ('it.allBlips(blips);WA.blips', 'window.MTAIlhaMundo?window.MTAIlhaMundo.abrindoMapa(Vh):it.allBlips(blips);WA.blips'),
    ('it.blips(WA.blips),Tt.cops.length', 'window.MTAIlhaMundo||it.blips(WA.blips),Tt.cops.length'),
    ('function gpsRoadPath(origin,target){', 'function gpsRoadPath(origin,target){if(window.MTAIlhaMundo)return window.MTAIlhaMundo.rota(origin,target);'),
    (',KM=25;', ',KM=25;window.MTAIlhaMundo&&(KM=0,zh.splice(0,zh.length,...window.MTAIlha.destinos.map(q=>[q.nome,q.x,q.z])));'),
    ('function Ph(i){if(Te!=="map"||!zh[i])return;', 'function Ph(i){if(Te!=="map"||!zh[i])return;if(window.MTAIlhaMundo)return window.MTAIlhaMundo.onibus(i);'),
    # helicóptero: 350 km/h de ponta (97,3 m/s), sem derrapar nas curvas; na ilha sobe acima dos morros
    ('if(g&&o)i.vx+=(r*a*s.accel-i.vx*.5)*A,i.vz+=(B*a*s.accel-i.vz*.5)*A;',
     'if(g&&o){let F=Math.max(s.accel,27),h=i.vx*r+i.vz*B,l=(i.vx*B-i.vz*r)*Math.exp(-A*1.1);h+=((a<0?a*.4:a)*F-h*(a?F/97.3:.55))*A;i.vx=r*h+B*l;i.vz=B*h-r*l}'),
    # 450 km/h (125 m/s): o acelerador abre aos poucos (22% ao tocar, 100% em ~7 s de tecla presa); toques curtos dão ajuste fino
    ('h+=((a<0?a*.4:a)*F-h*(a?F/97.3:.55))*A;',
     'let G=i.gas=a?Math.min(1,Math.max(i.gas||.22,Math.abs(h)/125)+A/8):.22,C=a*h<0;F*=.3+.7*G;h=Math.min(125,h+((a<0?a*.4:a)*F-h*(a&&!C?F/(140*G):.55))*A);'),
    # população do mar e do ar: rotas da ilha, mais barcos nos dois jogos, sem patrulha militar na ilha
    ('[600,1470]]}];', '[600,1470]]}];window.MTARotasIlha&&n8.splice(0,1/0,...window.MTARotasIlha);'),
    ('for(let r of n8)for(let B=0;B<r.pts.length;B++){let E=Math.hypot(r.pts[B][0]-s,r.pts[B][1]-n);E<w', 'for(let r of n8)for(let q=.6+this.rng()*.8,B=0;B<r.pts.length;B++){let E=q*Math.hypot(r.pts[B][0]-s,r.pts[B][1]-n);E<w'),
    ('.length<this.opt.boats)', '.length<this.opt.boats*(window.MTAIlhaMundo?2.4:1.8))'),
    ('this.boatT=1.5', 'this.boatT=.8'),
    ('if(a&&w<520){', 'if(a&&w<(window.MTAIlhaMundo?760:520)){'),
    ('if(w>700&&!this.visible(o.pos.x,0', 'if(w>(window.MTAIlhaMundo?950:700)&&!this.visible(o.pos.x,0'),
    ('.length<this.opt.cars&&', '.length<this.opt.cars*(window.MTAIlhaMundo?1.25:1)&&'),
    ('updateMilitaryPatrol(dt,player,camera){', 'updateMilitaryPatrol(dt,player,camera){if(window.MTAIlhaMundo)return;'),
    # os prédios antigos (~1,5 s) nem são montados na ilha: sairiam de cena antes do primeiro quadro
    ('XM=HI(Se,Pt,ai,{locals:Pi})', 'XM=window.MTAIlhaMundo?{placed:[],parking:[],palms:[],officeLots:[],nightMats:[],envMats:[]}:HI(Se,Pt,ai,{locals:Pi})'),
    (',KM=25;window.MTAIlhaMundo', ',KM=25;window.MTAParadas={lista:zh,beira:gP,estacionar:v=>spawnParked(v,!0)};window.MTAIlhaMundo'),
    ('i.pos.y>260&&(i.pos.y=260,', 'i.pos.y>(i.pos.x>1e4?750:260)&&(i.pos.y=i.pos.x>1e4?750:260,'),
]


def main():
    texto = ALVO.read_bytes().decode('utf-8')
    crlf = '\r\n' in texto
    feitas = 0
    # marcos com modelo próprio e endereços visitáveis, antes do motor
    if 'ilha-marcos.js' not in texto:
        texto, n = re.subn(r'(<script src="assets/manezinho/ilha-motor\.js\?v=\w+"><\\/script>)',
                           r'<script src="assets/manezinho/ilha/marcos.js?v=0"><\\/script><script src="assets/manezinho/ilha-marcos.js?v=0"><\\/script><script src="assets/manezinho/ilha-lugares.js?v=0"><\\/script>\1', texto)
        if n != 1:
            raise SystemExit('carregador da ilha não encontrado')
    # navios, barcos e praias (rotas antes do jogo; guarda-sóis depois do motor)
    if 'ilha/mar.js' not in texto:
        texto, n = re.subn(r'(<script src="assets/manezinho/ilha-motor\.js\?v=\w+"><\\/script>)',
                           r'<script src="assets/manezinho/ilha/mar.js?v=0"><\\/script>\1<script src="assets/manezinho/ilha-mar.js?v=0"><\\/script>', texto)
        if n != 1:
            raise SystemExit('carregador da ilha não encontrado')
    # helicópteros e lugar de nascer, nos dois jogos
    if 'helicopteros.js' not in texto:
        texto, n = re.subn(r'(<script src="assets/manezinho/casario\.js\?v=\w+"></script>)', r'\1<script src="assets/manezinho/helicopteros.js?v=0"></script>', texto)
        if n != 1:
            raise SystemExit('lugar de helicopteros.js não encontrado')
    # módulo do L04, depois do motor
    if 'ilha-mundo.js' not in texto:
        texto, n = re.subn(r'(<script src="assets/manezinho/ilha-motor\.js\?v=\w+"><\\/script>)',
                           r'\1<script src="assets/manezinho/ilha-mundo.js?v=0"><\\/script>', texto)
        if n != 1:
            raise SystemExit('carregador da ilha não encontrado')
    for k, (velho, novo) in enumerate(TROCAS):
        # como o trecho fica depois das trocas seguintes, para não aplicar duas vezes
        final = novo
        for v, n in TROCAS[k + 1:]:
            final = final.replace(v, n)
        if crlf:
            velho, novo, final = (q.replace('\n', '\r\n') for q in (velho, novo, final))
        if novo in texto or final in texto or ('has("ilha")' in novo and 'has("ilha")' in texto) or ('entrada.js' in novo and 'entrada.js' in texto):
            continue
        n = texto.count(velho)
        if n != 1:
            raise SystemExit(f'{n} ocorrências de: {velho[:90]!r}')
        texto = texto.replace(velho, novo)
        feitas += 1
    ALVO.write_bytes(texto.encode('utf-8'))
    print(f'{feitas} ganchos aplicados, {len(TROCAS) - feitas} já estavam lá')


if __name__ == '__main__':
    main()
