function coverArt(){
  /* capa: distribuição de perdas da carteira (Vasicek, PD 3%, rho 15%), com perda esperada e percentil 99,9% */
  const svg = $('#coverArt'); let s = '';
  const phi = x => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI), Phi = x => { const t = 1/(1+.2316419*Math.abs(x)), p = phi(x)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429)))); return x>=0 ? 1-p : p; };
  const inv = p => { let a = -8, b = 8; for (let i=0;i<60;i++){ const m = (a+b)/2; Phi(m)<p ? a = m : b = m; } return (a+b)/2; };
  const PD = .03, r = .15, cdf = l => Phi((Math.sqrt(1-r)*inv(l)-inv(PD))/Math.sqrt(r)), n = 30, mx = .28, base = 80;
  const v = Array.from({length:n}, (_,i)=> cdf((i+1)*mx/n) - (i ? cdf(i*mx/n) : 0)), M = Math.max(...v), X = l => 14 + l/mx*232;
  v.forEach((q,i)=>{ const l = (i+.5)*mx/n, h = Math.max(1.2, q/M*62); s += `<rect class="ca-n${l<PD?' b':(l>.229?' g':'')}" x="${(X(i*mx/n)).toFixed(1)}" y="${(base-h).toFixed(1)}" width="6.2" height="${h.toFixed(1)}"/>`; });
  s += `<line class="ca-l" x1="10" y1="${base}" x2="250" y2="${base}"/><line class="ca-l on" x1="${X(PD)}" y1="10" x2="${X(PD)}" y2="${base}"/><line class="ca-l on" x1="${X(.229)}" y1="30" x2="${X(.229)}" y2="${base}" style="animation-delay:400ms"/>`;
  svg.innerHTML = s;
}
