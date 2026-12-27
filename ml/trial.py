import json,re,sys,numpy as np,os
lab=json.load(open('labels.json')); meta={}
for l in('steam','smoke','clear'):
    if os.path.exists(f'list_{l}.json'):
        for x in json.load(open(f'list_{l}.json',encoding='utf-8')).values(): meta[x.get('id')]=x
ids=[i for i in sorted(lab) if os.path.exists(f'patch/{i}_1.f32')]; y=np.array([lab[i] for i in ids]); n=len(ids)
who=[re.sub('<[^>]+>','',meta.get(i,{}).get('artist','') or i).strip().lower()[:40] or i for i in ids]
T=np.zeros((n,2,257,384),np.float32);C=np.zeros((n,2,256,3),np.float32)
for a,i in enumerate(ids):
    for f in(0,1):
        b=np.fromfile(f'patch/{i}_{f}.f32',np.float32); T[a,f]=b[:257*384].reshape(257,384); C[a,f]=b[257*384:].reshape(256,3)
cls=T[:,:,0]; pat=T[:,:,1:]; mean=pat.mean(2)
lin=np.where(C<=.04045,C/12.92,((C+.055)/1.055)**2.4); L=lin@np.array([.2126,.7152,.0722],np.float32); sat=C.max(-1)-C.min(-1); warm=C[...,0]-C[...,2]
def std(X,tr): m=X[tr].reshape(-1,X.shape[-1]).mean(0); s=X[tr].reshape(-1,X.shape[-1]).std(0)+1e-3; return m,s
def fit(X,Y,l2,it=300):
    U,S,Vt=np.linalg.svd(X,full_matrices=False); Z=U*S; W=np.zeros((Z.shape[1],3));b=np.zeros(3);V=W*0;vb=b*0; cnt=np.bincount(Y,minlength=3); wt=1/(3*cnt[Y]); O=np.eye(3)[Y]; lr=.9/((S[0]**2)/len(Y)*1.0+l2)
    for _ in range(it):
        z=Z@W+b; z-=z.max(1,keepdims=True); p=np.exp(z);p/=p.sum(1,keepdims=True); g=(p-O)*wt[:,None]; V=.9*V-lr*.6*(Z.T@g+l2*W); vb=.9*vb-.3*g.sum(0); W+=V;b+=vb
    return Vt.T@W,b
def color(top,a,f):
    k=top; l=L[a,f]; rest=np.setdiff1d(np.arange(256),k); up=rest[rest<144]; sky=np.percentile(l[up],70) if len(up) else l.mean(); t=l[k]; r=np.cbrt(t.mean())-np.cbrt(sky)
    return [np.cbrt(t.mean()),np.cbrt(np.percentile(t,15)),np.cbrt(np.percentile(t,85)),r,np.cbrt(np.percentile(t,15))-np.cbrt(sky),np.cbrt(np.percentile(t,85))-np.cbrt(sky),sat[a,f,k].mean(),warm[a,f,k].mean(),np.cbrt(sky),np.cbrt(l.mean()),np.cbrt(np.percentile(l,90)),sat[a,f].mean()]
def run(var,l2,seed):
    rng=np.random.default_rng(seed); gs=sorted(set(who)); rng.shuffle(gs); gs.sort(key=lambda g:-who.count(g)); load=[0]*5;fo={}
    for g in gs: k=int(np.argmin(load)); fo[g]=k; load[k]+=who.count(g)
    F=np.array([fo[w] for w in who]); P=np.zeros((n,3))
    for k in range(5):
        tr=F!=k; te=~tr; Y=np.repeat(y[tr],2)
        m,s=std(mean,tr); q=(mean-m)/s/np.sqrt(384); W,b=fit(q[tr].reshape(-1,384),Y,.003)
        blocks=[(cls-std(cls,tr)[0])/std(cls,tr)[1]/np.sqrt(384),q]
        if var!='base':
            pl=((pat-m)/s/np.sqrt(384))@W; sc=np.maximum(pl[...,0],pl[...,1])-pl[...,2]; top=np.argsort(-sc,-1)[...,:20]
            if 'top' in var: tm=np.take_along_axis(pat,top[...,None],2).mean(2); mm,ss=std(tm,tr); blocks.append((tm-mm)/ss/np.sqrt(384))
            if 'col' in var: co=np.array([[color(top[a,f],a,f) for f in(0,1)] for a in range(n)],np.float32); mm,ss=std(co,tr); blocks.append((co-mm)/ss/np.sqrt(12)*float(var.split('*')[1] if '*' in var else 1))
        X=np.concatenate(blocks,-1).astype(np.float64); W,b=fit(X[tr].reshape(-1,X.shape[-1]),Y,l2); z=X[te,0]@W+b; z-=z.max(1,keepdims=True);p=np.exp(z);P[te]=p/p.sum(1,keepdims=True)
    return P
if __name__=='__main__':
    for var in sys.argv[1].split(','):
        for l2 in(.001,.004,.015):
            r=[]; sm=[]; ss=[]
            for sd in(1,2,3): P=run(var,l2,sd); h=P.argmax(1); r.append((h==y).mean()); pq=y<2; sm.append((P[pq,:2].argmax(1)==y[pq]).mean()); su=P.max(1)>=.6; ss.append(((h==y)[su].mean(),su.mean()))
            print(var,l2,'всего %.3f дым/пар %.3f уверенные %.3f доля %.2f'%(np.mean(r),np.mean(sm),*np.mean(ss,0)),flush=True)
