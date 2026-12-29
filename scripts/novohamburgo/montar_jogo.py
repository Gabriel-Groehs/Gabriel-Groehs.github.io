"""Gera vale_dos_sinos_gta.html a partir de floripa_gta.html.

Uso: python scripts/novohamburgo/montar_jogo.py

O motor (three.js, personagens, veículos, armas, polícia) é o mesmo da Floripa Completa e não é editado aqui: esta página
troca os textos, os scripts da cidade e os protagonistas. O que é do Vale dos Sinos mora em assets/novohamburgo/.
"""
import hashlib
from pathlib import Path
import re

RAIZ = Path(__file__).resolve().parents[2]
NOSSOS = RAIZ / 'assets/novohamburgo'
# módulos de Floripa que não têm papel aqui
FORA = ['entrada', 'mansao-acores', 'ilha-banhistas', 'ilha-mar', 'ilha/mar', 'ilha-obras']
TROCAS = {'ilha/grafo': 'dados/grafo', 'ilha/marcos': 'dados/marcos', 'ilha-visual': 'nh-visual', 'ilha-marcos': 'nh-marcos', 'ilha-lugares': 'nh-lugares', 'ilha-motor': 'nh-motor', 'ilha-mundo': 'nh-mundo', 'helicopteros': 'nh-helicopteros', 'cidade-visitavel': 'nh-visitavel'}
DEPOIS = {'dados/grafo': ['vs-graficos', 'vs-terreos', 'dados/falsos', 'dados/cidades'], 'nh-marcos': ['vs-modelos', 'vs-abril', 'vs-fachadas', 'vs-centro', 'vs-praca', 'vs-calcadao', 'vs-outlet', 'vs-tunel', 'vs-litoral', 'dados/bourbon', 'vs-bourbon', 'nh-cidade', 'dados/canteiro', 'vs-mauricio', 'dados/avenidas', 'vs-avenidas', 'dados/zoo', 'vs-zoo', 'vs-sapucaia', 'vs-marcos-sul', 'vs-campus1', 'vs-marcos-vale', 'vs-detalhes-nh', 'vs-gente', 'vs-plantas'], 'nh-mundo': ['vs-missoes', 'vs-viagem', 'vs-fluidez', 'vs-oclusao', 'vs-portas', 'vs-dudu', 'dados/paradas', 'vs-onibus', 'vs-estacionados'], 'expansao': ['nh-personagens', 'nh-falas']}

TEXTOS = [
    ('Ó-lhó-lhó, que malandro!', 'Bah, que malandro!'), ('Paraquedas aberto, manezinho!', 'Paraquedas aberto, tchê!'), ('Pôr do sol na Ilha!', 'Pôr do sol no Vale!'),
    ('Rajadas de vento sul na Ilha.', 'Rajadas de minuano no Vale.'), ('<b>Vento sul chegando!</b> Ó, vai chover, querido!', '<b>Minuano chegando!</b> Vai chover, tchê!'),
    ('<b>Vento sul!</b> Chuva na Ilha.', '<b>Minuano!</b> Chuva no Vale do Sinos.'), ('Reforços máximos na Ilha.', 'Reforços máximos na cidade.'), ('Acendendo os postes da Beira-Mar…', 'Acendendo os postes da Nações Unidas…'), ('Plantando coqueiros no Campeche', 'Plantando ipês e plátanos'),
    ('Aqui é o Exército, manezinho!', 'Aqui é o Exército, tchê!'), ('Bom proveito, querido!', 'Bom proveito, tchê!'), ('Cuidado com o buraco, querido!', 'Cuidado com o buraco, tchê!'), ('Dazumbanda, aproveita!', 'Aproveita, tchê!'),
    ('Encosta, manezinho!', 'Brigada Militar, encosta!'), ('Foge, manezinho!', 'Foge, tchê!'), ('Ixtepô! Sai de perto!', 'Bah! Sai de perto!'), ('Tás liso! A passagem custa R$', 'Tu tá liso! A passagem custa R$'),
    ('Tás liso, querido? Volta com dinheiro, ó!', 'Tá liso, tchê? Volta com dinheiro!'), ('Tás tolo, carro?', 'Tá louco, carro?'), ('Tás tolo, que pressa!', 'Bah, que pressa!'), ('Ó-lhó-lhó, que motorista!', 'Bah, que motorista!'),
    ('racing?"Autódromo da Ilha"', 'racing?"Autódromo do Vale"'), ('Taxista da Ilha', 'Taxista do Vale'), ('Malandro da Ilha', 'Malandro do Vale'), ('Agora tu és', 'Agora tu é'), ('Rádio Rancho da Ilha', 'Rádio Vale do Sinos'), ('Temporal de vento sul', 'Temporal de minuano'), ('TEJE PRESO!', 'TÁ PRESO, TCHÊ!'),
    ('mane:"manezinho",surfista:"surfista",rendeira:"vó"}[J.charId]||"manezinho"', 'mane:"vizinho",dudunews:"Dudu"}[J.charId]||"vizinho"'),
]


def versao(p):
    return hashlib.sha256(p.read_bytes().replace(b'\r\n', b'\n')).hexdigest()[:12]


def tag(nome):
    extra = f'<script>window.VSEnderecosVersao="{versao(NOSSOS / "dados/enderecos.js")}"</script>' if nome == 'dados/cidades' else ''      # a lista de ruas só carrega na primeira busca
    return f'<script src="assets/novohamburgo/{nome}.js?v={versao(NOSSOS / (nome + ".js"))}"></script>' + extra


def troca(s, a, b, n=1):
    if s.count(a) < 1 or n and s.count(a) != n:
        raise SystemExit(f'trecho com {s.count(a)} ocorrências (esperava {n}): {a[:110]}')
    return s.replace(a, b)


def regex(s, padrao, novo):
    s, n = re.subn(padrao, lambda m: novo, s, count=1, flags=re.S)
    if n != 1:
        raise SystemExit('trecho não encontrado: ' + padrao)
    return s


def visitavel():
    """nh-visitavel.js: as salas do jogo, com o modo `rua` (interior na altura real, sem antessala; ver vs-portas.js). Gerado, não editar."""
    s = (RAIZ / 'assets/manezinho/cidade-visitavel.js').read_bytes().decode('utf-8').replace('\r\n', '\n')
    s = troca(s, 'h:()=>p.y,tol:.62', 'h:()=>site.fora?.()?-1e5:p.y,tol:.62')
    s = troca(s, 'h:(_,gx,gz)=>y+from', 'h:(_,gx,gz)=>site.fora?.()?-1e5:y+from')
    s = troca(s, 'if(site.interno){fechado();return;}', 'if(site.interno){if(!site.rua)fechado();return;}')
    # calçada, marquise e letreiro da frente: na rua eles já existem no prédio de verdade
    s = troca(s, '          slab(0,D+2.85,W*2,5.7,0,concrete);\n          label(', '          if(!site.rua)slab(0,D+2.85,W*2,5.7,0,concrete);\n          if(!site.rua)label(')
    s = troca(s, '          box(0,3.72,D+1.35,22,.28,2.7,metal);', '          if(!site.rua)box(0,3.72,D+1.35,22,.28,2.7,metal);')
    s = troca(s, '      slab(0,D+3.2,W*2,6.45,0,concrete);\n      box(0,5.39,0,W*2+.55,.28,D*2+.55,metal);\n      box(0,4.0,D+1.65,12.6,.23,3.4,0x3c6b73);\n      label(', '      if(!site.rua)slab(0,D+3.2,W*2,6.45,0,concrete);\n      box(0,5.39,0,W*2+.55,.28,D*2+.55,metal);\n      if(!site.rua)box(0,4.0,D+1.65,12.6,.23,3.4,0x3c6b73);\n      if(!site.rua)label(')
    (NOSSOS / 'nh-visitavel.js').write_bytes(('/* GERADO por scripts/novohamburgo/montar_jogo.py a partir de assets/manezinho/cidade-visitavel.js */\n' + s).encode('utf-8'))


def main():
    visitavel()
    s = (RAIZ / 'floripa_gta.html').read_bytes().decode('utf-8').replace('\r\n', '\n')
    # ---- scripts
    def script(m):
        nome = m.group(1)
        if nome in FORA:
            return ''
        if nome in TROCAS:
            novo = TROCAS[nome]
            return '\n'.join(tag(q) for q in [novo, *DEPOIS.get(novo, [])])
        if nome.startswith('ilha'):       # módulo próprio de Florianópolis que entrou depois: aqui não tem papel
            return ''
        return '\n'.join([m.group(0), *(tag(q) for q in DEPOIS.get(nome, []))])
    s = re.sub(r'<script src="assets/manezinho/([\w/-]+)\.js(?:\?v=\w+)?"></script>', script, s)
    s = troca(s, '(U&&a.x>1e4?window.MTAIlhaSocorro.trilha(U,l.pos):U)', 'U')      # rota da ambulância de Floripa
    s = troca(s, 'dataset.jogo="floripa"', 'dataset.jogo="novohamburgo"')
    # ---- título, menus e textos fixos
    s = troca(s, '<title>Floripa TA</title>', '<title>Vale dos Sinos GTA</title>')
    s = regex(s, r'<meta name="description" content="[^"]*">', '<meta name="description" content="Jogo 3D de mundo aberto com as ruas reais de Novo Hamburgo, São Leopoldo, Sapucaia do Sul, Esteio, Campo Bom, Estância Velha, Ivoti, Tramandaí e Imbé: Trensurb, BR-116, Hamburgo Velho, Fenac e Feevale.">')
    s = troca(s, 'aria-label="Manezinho TA"', 'aria-label="Vale dos Sinos GTA"')
    s = troca(s, '<span class="m">Floripa</span><span class="ta">TA</span>', '<span class="m">Vale dos Sinos</span><span class="ta">GTA</span>')
    s = troca(s, '<span class="m">Manezinho</span><span class="ta">TA</span>', '<span class="m">Vale dos Sinos</span><span class="ta">GTA</span>')
    s = troca(s, 'Ilha da Magia · Florianópolis', 'Vale do Sinos · Rio Grande do Sul')
    s = troca(s, 'Construindo a Ilha…', 'Abrindo as ruas do Vale dos Sinos…')
    s = regex(s, r'(?<=id="map-menu-region">)[^<]*', 'Novo Hamburgo · São Leopoldo · Sapucaia · Esteio · Campo Bom · Estância Velha · Ivoti · Tramandaí · Imbé')
    s = regex(s, r'<details class="news" id="news" open>.*?</details>', '')
    chips = '<button class="chip char" data-c="mane" type="button"><i class="c-mane"></i>Homem comum</button><button class="chip char" data-c="dudunews" type="button"><i class="c-surfista"></i>Dudunews</button>'
    s, n = re.subn(r'<button class="chip char" data-c="mane".*?Vó Rendeira</button>', lambda m: chips, s, flags=re.S)
    assert n == 2, n
    s = troca(s, 'Mapa da Ilha', 'Mapa da cidade')
    s = troca(s, 'Voltar pra Praça da Figueira', 'Voltar para o Centro')
    s = troca(s, 'Elevadores da Beira-Mar', 'Marcar no GPS')
    s = troca(s, 'Mapa da ilha com destinos do GPS', 'Mapa da cidade com destinos do GPS')
    s = troca(s, 'Rende 2% a cada dia na Ilha.', 'Rende 2% a cada dia.')
    s = troca(s, 'VIROU PIRÃO!', 'SE FOI O BOI COM A CORDA!')
    # ---- protagonistas
    s = troca(s, 'mane:{name:"Manezinho",make:i=>dz(i),', 'mane:{name:"Homem comum",make:i=>Mg(i),')
    s = troca(s, 'surfista:{name:"Surfista",make:i=>hz(i),weapons:["punho","prancha",', 'dudunews:{name:"Dudunews",make:i=>Mg(i),weapons:["punho",')
    s = s.replace('weapons:["punho","tainha","vara","tarrafa",', 'weapons:["punho",').replace('weapons:["punho","vara","espada"', 'weapons:["punho","espada"')
    s = regex(s, r',rendeira:\{name:"V\\xF3 Rendeira",make:i=>Cz\(i\),weapons:\[[^\]]*\]\}', '')
    s = troca(s, 'window.MTAHeroes?.attach(avatar,i,', 'window.MTAHeroes?.attach(avatar,"nh-"+i,')
    s = troca(s, 'if(i==="mane")window.MTAHeroes?.applyManeOutfit(avatar,UA.maneOutfit);', '')
    s = troca(s, 'var Rl=["mane","surfista","rendeira"];', 'var Rl=["mane","dudunews"];')
    s = troca(s, 'new Set(["samurai-warrior-character","man-in-business-suit"])', 'new Set([])')
    s = troca(s, 'const avatar=i==="mane"&&!window.MTAActors?.model("sam")?Mg(Pt):Jn[i].make(Pt);', 'const avatar=Jn[i].make(Pt);')
    # ---- jeito de falar
    s = regex(s, r"\bvar Zl=\[.*?\](?=,Pl=)", 'var Zl=window.NHFalas.dicas')
    s = troca(s, 'var Rl=["mane","dudunews"];', 'var Rl=["mane","dudunews"];for(const k in qe)k in NHFalas.falas?qe[k]=NHFalas.falas[k]:0;')
    esc = lambda t: ''.join(c if ord(c) < 128 else f'\\x{ord(c):02X}' if ord(c) < 256 else f'\\u{ord(c):04X}' for c in t)
    for a, b in TEXTOS:
        achou = [(q, w) for q, w in ((a, b), (esc(a), esc(b))) if q in s]
        if not achou:
            print('  texto ausente:', a)
        for q, w in achou:
            s = s.replace(q, w)
    # ---- entrar andando: a câmera encurta aos poucos ao passar a porta, sem salto
    s = troca(s, 't=(bs?3.7:D?6.6:5.4)*HA.zoom', 't=(HA.tS=(HA.tS??5.4)+((bs?3.7:D?6.6:5.4)-(HA.tS??5.4))*Math.min(1,i*3))*HA.zoom')
    # ---- perfis de gráficos (vs-graficos.js)
    # ---- o Dudu News é o protagonista e o jogo não tem música de rádio
    s = troca(s, 'muted:!1,char:"mane"', 'muted:!1,char:"dudunews"')
    s = troca(s, 'i&&Object.assign(UA,i)}catch{}', 'i&&Object.assign(UA,i)}catch{}UA.dudu||(UA.dudu=1,UA.char="dudunews");')
    s = troca(s, 'var Rl=["mane","dudunews"];', 'var Rl=["dudunews","mane"];')
    s = troca(s, 'dudunews:{name:"Dudunews"', 'dudunews:{name:"Dudu News"')
    par = re.compile(r'(<button class="chip char" data-c="mane"[^>]*>.*?</button>)(<button class="chip char" data-c="dudunews"[^>]*>.*?</button>)')
    assert len(par.findall(s)) == 2
    s = par.sub(lambda m: m.group(2).replace('Dudunews', 'Dudu News') + m.group(1), s)
    s = troca(s, r'[Ie("T"),"trocar personagem"],[Ie("M"),"mapa \xB7 "', r'[Ie("T"),"trocar personagem"],[Ie("L"),"ir para rua, CEP, cidade"],[Ie("M"),"mapa \xB7 "')
    # ---- Frederico Groehs Neto: o senhor de terno e gravata (nh-personagens.js veste o modelo)
    s = troca(s, 'dudunews:{name:"Dudu News",make:i=>Mg(i),', 'frederico:{name:"Frederico Groehs Neto",make:i=>Mg(i),weapons:["punho","espada","revolver","pistola","escopeta","rifle","metralhadora","bazuca","katana","sabre"]},dudunews:{name:"Dudu News",make:i=>Mg(i),')
    s = troca(s, 'var Rl=["dudunews","mane"];', 'var Rl=["dudunews","frederico","mane"];')
    s = troca(s, 'mane:"vizinho",dudunews:"Dudu"}', 'mane:"vizinho",dudunews:"Dudu",frederico:"seu Frederico"}')
    fred = '<button class="chip char" data-c="frederico" type="button"><i class="c-frederico"></i>Frederico Groehs Neto</button>'
    s, n = re.subn(r'(?=<button class="chip char" data-c="mane")', lambda m: fred, s)
    assert n == 2, n
    s = troca(s, '.c-terno {', '.chip.char .c-frederico { background: radial-gradient(circle at 50% 41%, #e0b090 29%, transparent 30%), linear-gradient(#e9e9e6 0 34%, #1c2740 34%); }\n.c-terno {')
    s = troca(s, 'this.stationId="rancho"', 'this.stationId=null')
    s = troca(s, 'acceptsFiles(id){return id==="rock80-local"||id==="daza-local"||id==="custom"}', 'acceptsFiles(id){return false}')
    s = troca(s, 'WA.radio(_A.nextStation());UA.station=_A.stationId', '0')
    s = troca(s, 'UA.station!==void 0&&_A.stationList', '!1&&_A.stationList')
    s = troca(s, r'[tt("BIBI \xB7 R\xC1DIO"),"buzina e esta\xE7\xE3o"]', '[tt("BIBI"),"buzina"]')
    s = troca(s, r'"buzina \xB7 "+Ie("R")+" r\xE1dio"', '"buzina"')
    s = troca(s, r'[Ie("R"),"r\xE1dio \xB7 "+Ie("E")+" sair"]', '[Ie("E"),"sair"]')
    s = troca(s, r',[Ie("R"),"r\xE1dio"],[Ie("E"),"pular', ',[Ie("E"),"pular')
    s = troca(s, r'<kbd>R</kbd> r\xE1dio \xB7 <kbd>G</kbd> guia', '<kbd>G</kbd> guia')
    s = troca(s, r'"Liga o r\xE1dio a\xED, \xF3!"', '"Deixa a janela aberta, tch\xEA!"')
    s = troca(s, '</style>', '.music,#b-radio,.row:has(#m-radio),.row:has(#m-foot){display:none!important}\n</style>')
    s = troca(s, 'Nt=ah[_t];', 'Nt=window.VSGraficos?.aplicar(ah[_t],_t)??ah[_t];')
    # ---- os shaders das sombras e dos interiores ficam prontos ainda na tela de carregamento
    s = troca(s, 'await MTAPrecompile(Se,xe);', 'MTAPrecompile.alvo=()=>ys&&(ys.readBuffer||ys.renderTarget1)||null;await MTAPrecompile(Se,xe);await window.VSFluidez?.aquecer?.();await window.VSPortas?.aquecer?.();')
    # ---- progresso próprio: não mistura com o de Floripa
    s = regex(s, r'\boh=window\.MTACentroIntegrado\?[^,;]*', 'oh="novo-hamburgo-ta-v1"')
    (RAIZ / 'vale_dos_sinos_gta.html').write_bytes(s.encode('utf-8'))
    print(f'vale_dos_sinos_gta.html: {len(s) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
