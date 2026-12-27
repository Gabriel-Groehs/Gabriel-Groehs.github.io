# Independent reference implementations (Python), written from textbook definitions, not from the page code.
import math
N=lambda x:0.5*(1+math.erf(x/math.sqrt(2)))
phi=lambda x:math.exp(-x*x/2)/math.sqrt(2*math.pi)
def Ninv(p):
    lo,hi=-12,12
    for _ in range(200):
        m=(lo+hi)/2
        if N(m)<p: lo=m
        else: hi=m
    return (lo+hi)/2
def bs(S,K,r,s,T,put=False):
    r/=100; s/=100; d1=(math.log(S/K)+(r+s*s/2)*T)/(s*math.sqrt(T)); d2=d1-s*math.sqrt(T)
    if put: return K*math.exp(-r*T)*N(-d2)-S*N(-d1)
    return S*N(d1)-K*math.exp(-r*T)*N(d2)
def d1(S,K,r,s,T): r/=100; s/=100; return (math.log(S/K)+(r+s*s/2)*T)/(s*math.sqrt(T))
def bond(C,y,n,F): return sum(C/(1+y/100)**t for t in range(1,int(n)+1))+F/(1+y/100)**int(n)
def ytm(P,C,F,n):
    lo,hi=-0.99,5
    for _ in range(300):
        m=(lo+hi)/2
        if bond(C,m*100,n,F)>P: lo=m
        else: hi=m
    return 100*(lo+hi)/2
def mac(C,F,y,n):
    n=int(n); cf=[(t,C+(F if t==n else 0)) for t in range(1,n+1)]
    pv=[c/(1+y/100)**t for t,c in cf]; return sum(t*p for (t,_),p in zip(cf,pv))/sum(pv)
def ecl(EAD,LGD,p,r,T): return sum(EAD*LGD/100*(1-p/100)**(t-1)*(p/100)/(1+r/100)**t for t in range(1,int(T)+1))
def iv(C):
    lo,hi=1e-5,10
    for _ in range(200):
        m=(lo+hi)/2
        if bs(100,100,3,m*100,1)<C: lo=m
        else: hi=m
    return 100*(lo+hi)/2
REF={
'portfolio-variance':lambda w,s1,s2,r: math.sqrt(w*w*s1*s1+(1-w)**2*s2*s2+2*w*(1-w)*r*s1*s2),
'capm':lambda rf,rm,b: rf+b*(rm-rf),
'bayes':lambda p,s,f: 100*p*s/(p*s+(100-p)*f),
'binomial':lambda n,p: 100*(1-(1-p/100)**n),
'normal':lambda x,mu,s: 100*N((x-mu)/s),
'lognormal':lambda S,mu,s,T: S*math.exp((mu/100-(s/100)**2/2)*T),
'poisson':lambda l,k: 100*math.exp(-l)*l**k/math.factorial(int(k)),
'confidence-interval':lambda c,s,n: Ninv((1+c/100)/2)*s/math.sqrt(n),
'fx':lambda S,rd,rf,T: S*math.exp((rd-rf)*T/100),
'put-call':lambda c,K,r,T,S: c+K*math.exp(-r*T/100)-S,
'rates':lambda r,m: 100*((1+r/(100*m))**m-1),
'mortgages':lambda P,r,n: P*(r/1200)/(1-(1+r/1200)**(-n)),
'smm-cpr':lambda c: 100*(1-(1-c/100)**(1/12)),
'risk-measures':lambda mu,s,a: mu+s*phi(Ninv(a/100))/(1-a/100),
'parametric-var':lambda V,s,h,a: V*s/100*math.sqrt(h)*Ninv(a/100),
'credit-el-ul':lambda E,L,P: E*L/100*math.sqrt(P/100*(1-P/100)),
'bond-price':lambda C,y,n,F: bond(C,y,n,F),
'ytm':lambda P,C,F,n: ytm(P,C,F,n),
'macaulay-calc':lambda C,F,y,n: mac(C,F,y,n),
'convexity':lambda D,C,dy: 100*(-D*dy/1e4+C*(dy/1e4)**2/2),
'bsm':lambda S,K,r,s,T: bs(S,K,r,s,T),
'bsm-put':lambda S,K,r,s,T: bs(S,K,r,s,T,True),
'gamma-bsm':lambda S,K,r,s,T: phi(d1(S,K,r,s,T))/(S*s/100*math.sqrt(T)),
'vega-bsm':lambda S,K,r,s,T: S*phi(d1(S,K,r,s,T))*math.sqrt(T)/100,
'implied-vol':lambda C: iv(C),
'evt':lambda u,b,x,pu,a: u+b/x*((pu/(1-a/100))**x-1),
'backtest-kupiec':lambda n,x,p0: 2*((x*math.log((x/n)/(p0/100)) if x>0 else 0)+(n-x)*math.log((1-x/n)/(1-p0/100))),
'copula':lambda th: 2**(-1/th),
'vasicek':lambda th,r0,k,T: th+(r0-th)*math.exp(-k*T),
'merton':lambda V,D,mu,s,T: 100*N(-(math.log(V/D)+(mu/100-(s/100)**2/2)*T)/(s/100*math.sqrt(T))),
'hazard':lambda l,T: 100*(1-math.exp(-l*T/100)),
'expected-loss-term':lambda E,L,p,r,T: ecl(E,L,p,r,T),
'credit-var-vasicek':lambda E,L,P,R,a: E*L/100*N((Ninv(P/100)+math.sqrt(R)*Ninv(a/100))/math.sqrt(1-R)),
'lda':lambda l,m,s: math.sqrt(l*(s*s+m*m)),
'bic':lambda BI: .12*min(BI,1)+.15*max(0,min(BI,30)-1)+.18*max(0,BI-30),
'ilm':lambda A,BIC: math.log(math.e-1+(15*A/BIC)**0.8),
'lcr':lambda H,O,I: 100*H/(O-min(I,.75*O)),
'private-irr':lambda P,D1,D2: 100*((D1+math.sqrt(D1*D1+4*P*D2))/(2*P)-1),
'evt-es':lambda q,b,x,e: q+(b+x*e)/(1-x),
'pca-eigenvalue':lambda s1,s2,r: 50*(1+math.sqrt((s1*s1-s2*s2)**2+4*r*r*s1*s1*s2*s2)/(s1*s1+s2*s2)),
'black-litterman':lambda pi,v,q,O:(pi/v+q/O)/(1/v+1/O),
'historical-weights':lambda l,j,n: 100*(1-l)*l**j/(1-l**n),
}
# Fórmulas com regra por partes ou amostra (definições: Hull, Dowd, Jorion)
def _hvar(a,s):
    L=sorted([-4,-2,0,1,2,3,4,6,9,15]); n=len(L); k=math.ceil(round(a/100*n,12))  # posição empírica do quantil α
    return s*L[k-1]
def _hes(a,s):
    L=sorted([15,9,6,4,3,2,1,0,-2,-4],reverse=True); m=len(L)*(1-a/100); k=int(math.floor(m))
    return s*(sum(L[:k])+(m-k)*L[k])/m
REF.update({
'futures-margin':lambda I,B,Q,dF,M: max(0,I-(B+Q*dF)) if B+Q*dF<M else 0,
'barrier-path':lambda S,Mn,Bb,K: 0 if Mn<=Bb else max(S-K,0),
'historical-var':_hvar,
'historical-es':_hes,
'risk-coherence':lambda p,L,a: 0 if a/100<=(1-p/100)**2 else (L if a/100<=1-(p/100)**2 else 2*L),
})
