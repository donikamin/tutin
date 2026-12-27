# Итоговое обучение + честная проверка для сайта (снимки авторов, которых не было в обучении).
import html
from trial import *
P=run('top',.001,1); h=P.argmax(1); cm=[[int(((y==a)&(h==b)).sum()) for b in range(3)] for a in range(3)]
su=P.max(1)>=.6; print('cm',cm,'верно',int((h==y).sum()),'из',n,'уверенные',int((h==y)[su].sum()),'из',int(su.sum()),'авторов',len(set(who)))
strip=lambda s:' '.join(html.unescape(re.sub('<[^>]+>','',s or '')).split())
json.dump(dict(cm=cm,n=n,ok=int((h==y).sum()),authors=len(set(who)),sureN=int(su.sum()),sureOk=int((h==y)[su].sum()),pr=[dict(id=i,was=int(y[a]),said=int(h[a]),p=float(P[a].max())) for a,i in enumerate(ids)]),open('cv.json','w'))
ex=json.load(open('picks.json'))['ex']; off={who[a] for a,i in enumerate(ids) if i in ex}; tr=np.array([w not in off for w in who]); Y=np.repeat(y[tr],2)
m,s=std(mean,tr); s=s*np.sqrt(384); W,_=fit(((mean-m)/s)[tr].reshape(-1,384),Y,.003)
pl=((pat-m)/s)@W; sc=np.maximum(pl[...,0],pl[...,1])-pl[...,2]; top=np.argsort(-sc,-1)[...,:20]; tm=np.take_along_axis(pat,top[...,None],2).mean(2)
A=np.concatenate([cls,mean,tm],-1); mu,sd=std(A,tr); sd=sd*np.sqrt(384); w,b=fit(((A-mu)/sd)[tr].reshape(-1,1152).astype(np.float64),Y,.001)
r=lambda a:[float('%.6g'%v) for v in a]
json.dump(dict(find=dict(w=[r(W[:,c]) for c in range(3)],mu=r(m),sd=r(s),top=20),w=[r(w[:,c]) for c in range(3)],b=r(b),mu=r(mu),sd=r(sd)),open('../model/head.json','w'),separators=(',',':'))
z=((A[:,0]-mu)/sd)@w+b; z-=z.max(1,keepdims=True); p=np.exp(z); p/=p.sum(1,keepdims=True)
print('в обучении',int(tr.sum())); [print(i,y[ids.index(i)],p[ids.index(i)].round(3)) for i in ex]
