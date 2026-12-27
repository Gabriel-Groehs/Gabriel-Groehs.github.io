"""Rodada 003, achado 001-02 do Codex: ES = media do pior (1-c), com massa no limiar. Uso unico; aborta se algum trecho nao existir exatamente 1 vez."""
import json, os
H = os.path.dirname(os.path.abspath(__file__)); LOG = []
EX_PT = 'Exemplo: 99% de chance de perda 0 e 1% de perda 100; a 95%, VaR = 0 e ES = (1%·100 + 4%·0)/5% = 20'
EX_EN = 'Example: 99% chance of a zero loss and 1% chance of a loss of 100; at 95%, VaR = 0 and ES = (1%·100 + 4%·0)/5% = 20'
E = {
'notes.json': [
 ('Expected shortfall (ES) é a perda média condicional a ela ultrapassar o VaR: ES = E[L | L ≥ VaR]. Com cenários discretos, é a média das piores perdas além do quantil (ex.: média das 5 piores de 100 para 95%).',
  'Expected shortfall (ES) é a perda média no pior (1−c) dos casos. Com cenários discretos, some as piores perdas até completar a probabilidade 1−c, usando só parte do último cenário se preciso, e divida por 1−c (ex.: média das 5 piores de 100 para 95%). Se a perda é contínua, isso coincide com E[L | L ≥ VaR]; com muitas perdas iguais ao VaR, não. '+EX_PT+', enquanto E[L | L ≥ 0] daria 1.'),
 ('Expected shortfall (ES) is the average loss conditional on the loss exceeding VaR: ES = E[L | L ≥ VaR]. With discrete scenarios it is the mean of the worst losses beyond the quantile (e.g. the average of the 5 worst of 100 for 95%).',
  'Expected shortfall (ES) is the average loss in the worst (1−c) of cases. With discrete scenarios, add up the worst losses until they use up probability 1−c, taking only part of the last scenario if needed, and divide by 1−c (e.g. the average of the 5 worst of 100 for 95%). For a continuous loss this equals E[L | L ≥ VaR]; when many losses tie with VaR it does not. '+EX_EN+', while E[L | L ≥ 0] would give 1.'),
 ('"ES = E[L | L ≥ VaR]; L ~ N(μ, σ²): ES = μ + σ·φ(z_c)/(1−c)"', '"ES = (1/(1−c))·∫_c^1 VaR_u du; L ~ N(μ, σ²): ES = μ + σ·φ(z_c)/(1−c)"'),
 ('o ES é a média das perdas além dele. Não impõe', 'o ES é a média do pior 1% (aqui, as 5 piores). Não impõe'),
 ('ES is the average of the losses beyond it. It imposes', 'ES is the average of the worst 1% (here, the 5 worst). It imposes'),
 ('VaR_c = quantil_c(L) = −quantil_(1−c)(P&L); ES_c = E[L | L ≥ VaR_c]', 'VaR_c = quantil_c(L) = −quantil_(1−c)(P&L); ES_c = média do pior (1−c) de L'),
 ('VaR as a positive loss); ES = E[L | L ≥ VaR], L = −R', 'VaR as a positive loss); ES = (1/(1−c))·∫_c^1 VaR_u du, L = −R'),
 ('O ES é a perda média condicional a exceder o VaR. Com dados', 'O ES é a perda média no pior (1−α) dos casos. Com dados'),
 ('ES is the average loss conditional on exceeding VaR. With P&L data', 'ES is the average loss in the worst (1−α) of cases. With P&L data'),
 ('ES = E[perda | perda > VaR]; normal: ES =', 'ES = (1/(1−α))·∫_α^1 VaR_u du; normal: ES =')],
'deep/fx.json': [
 ('VaR expresso como perda positiva); ES = E[L | L ≥ VaR], L = −R', 'VaR expresso como perda positiva); ES = (1/(1−c))·∫_c^1 VaR_u du, L = −R'),
 ('VaR as a positive loss); ES = E[L | L ≥ VaR], L = −R', 'VaR as a positive loss); ES = (1/(1−c))·∫_c^1 VaR_u du, L = −R'),
 ('quantil_(1−c)(P&L); ES_c = E[L | L ≥ VaR_c]', 'quantil_(1−c)(P&L); ES_c = média do pior (1−c) de L'),
 ('quantile_(1−c)(P&L); ES_c = E[L | L ≥ VaR_c]', 'quantile_(1−c)(P&L); ES_c = mean of the worst (1−c) of L'),
 ('ES = E[perda | perda > VaR]; normal: ES =', 'ES = (1/(1−α))·∫_α^1 VaR_u du; normal: ES ='),
 ('ES = E[loss | loss > VaR]; normal: ES =', 'ES = (1/(1−α))·∫_α^1 VaR_u du; normal: ES =')],
'study/out_E.json': [
 ('corrige parte disso ao calcular a perda média condicional a L ≥ VaR; para L normal, ES = μ + σ·φ(z)/(1−c), sempre acima do VaR.', 'corrige parte disso ao calcular a perda média no pior (1−c) dos casos, nunca menor que o VaR; para L normal, ES = μ + σ·φ(z)/(1−c).'),
 ('**Expected shortfall** averages losses beyond VaR and is always larger.', '**Expected shortfall** averages the worst (1−c) of losses and is never smaller than VaR.'),
 ('é a média das perdas além do VaR e satisfaz ES ≥ VaR', 'é a média do pior (1−c) das perdas e satisfaz ES ≥ VaR'),
 ('is the mean loss beyond VaR and satisfies ES ≥ VaR', 'is the mean of the worst (1−c) of losses and satisfies ES ≥ VaR'),
 ('Perda média condicional a exceder o VaR: ES = E[L | L ≥ VaR]. Capta', 'Perda média no pior (1−c) dos casos: a média dos VaRs entre c e 1. Para perda contínua, equivale a E[L | L ≥ VaR]. Capta'),
 ('Average loss conditional on exceeding VaR: ES = E[L | L ≥ VaR]. Captures', 'Average loss in the worst (1−c) of cases: the mean of all VaRs from c to 1. For a continuous loss it equals E[L | L ≥ VaR]. Captures')],
'study/out_G.json': [('Perda média condicional a exceder o VaR; é medida coerente', 'Perda média no pior (1−α) dos casos; é medida coerente'), ('Average loss conditional on exceeding VaR; a coherent', 'Average loss in the worst (1−α) of cases; a coherent')],
'study/out_J.json': [('Perda média condicional a exceder o VaR, reportada', 'Perda média no pior (1−c) dos casos, reportada'), ('Average loss conditional on exceeding VaR, reported', 'Average loss in the worst (1−c) of cases, reported')],
'study/fund.json': [
 ('é a média das perdas além do VaR e, na mesma', 'é a média do pior (1−c) das perdas e, na mesma'), ('is the average loss beyond it, both positive', 'is the average of the worst (1−c) of losses, both positive'),
 ('Média das perdas que excedem o VaR; no mesmo nível', 'Média do pior (1−c) das perdas; no mesmo nível'), ('Average of losses beyond VaR; at the same level', 'Average of the worst (1−c) of losses; at the same level')],
'qbank.json': [('ES is the mean of losses beyond the VaR (here the 5 worst of 500)', 'ES is the mean of the worst 1% of losses (here the 5 worst of 500)'), ('o ES é a média das perdas além do VaR (aqui, as 5 piores de 500)', 'o ES é a média do pior 1% das perdas (aqui, as 5 piores de 500)')],
'deep/data/VRM-1.json': [
 ('It is the expected loss *given that* the loss is beyond VaR. You will also', 'It is the average loss in the worst $1−α$ of cases. When losses are continuous, that is the expected loss *given that* the loss is beyond VaR. You will also'),
 ('Ele é a perda esperada *dado que* a perda passou do VaR. Você também', 'Ele é a perda média no pior $1−α$ dos casos. Quando as perdas são contínuas, isso é a perda esperada *dado que* a perda passou do VaR. Você também'),
 ('**divide by** $1−α$. Forgetting the division is the most frequent error.', '**divide by** $1−α$. Forgetting the division is the most frequent error. The split matters when many scenarios tie with VaR. Suppose a loan loses 0 with probability 99% and 100 with probability 1%. At 95%, VaR is 0. The worst 5% holds the 1% of defaults plus 4% of zero losses, so ES is (1% × 100 + 4% × 0) / 5% = 20. Averaging every loss at or above VaR would mix in all the zeros and give 1, which is wrong.'),
 ('**divida por** $1−α$. Esquecer a divisão é o erro mais frequente.', '**divida por** $1−α$. Esquecer a divisão é o erro mais frequente. A divisão do último cenário importa quando muitos cenários empatam com o VaR. Suponha um empréstimo que perde 0 com probabilidade de 99% e 100 com probabilidade de 1%. A 95%, o VaR é 0. O pior 5% contém o 1% de default mais 4% de perdas zero, então o ES é (1% × 100 + 4% × 0) / 5% = 20. A média de todas as perdas iguais ou maiores que o VaR incluiria todos os zeros e daria 1, o que está errado.')]}
new = {}
for f, L in E.items():
    s = open(os.path.join(H, f), encoding='utf-8', newline='').read()
    for a, b in L:
        assert s.count(a) == 1, (f, s.count(a), a); s = s.replace(a, b); LOG.append({'arquivo': f, 'antes': a, 'depois': b})
    json.loads(s); new[f] = s
for f, s in new.items(): open(os.path.join(H, f), 'w', encoding='utf-8', newline='').write(s)
os.makedirs(os.path.join(H, 'relatorios', 'rodada_003'), exist_ok=True)
json.dump(LOG, open(os.path.join(H, 'relatorios', 'rodada_003', 'correcoes_es.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(len(LOG), 'trechos')
