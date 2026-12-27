# Списки + уменьшенные снимки. Можно запускать повторно: продолжит с места остановки.
import json,os,sys,time,urllib.request,urllib.error,hashlib
from cats import api
SRC={'smoke':['Black smoke','Smoking chimneys','Smoking factory chimneys by country','Black smoke by country','Smoking chimneys in Germany','Smoking chimneys in the Netherlands','Smoking chimneys in Ukraine'],
'clear':['Factory chimneys','Factory chimneys in unidentified locations','Cumulus clouds','Stratocumulus clouds','Panel buildings in Kazakhstan','Pavlodar','Blue sky','Chimneys in Germany']}
def load(l):
    f=f'list_{l}.json'; return json.load(open(f,encoding='utf-8')) if os.path.exists(f) else {}
def files(cat,label,out,d):
    q=api(generator='categorymembers',gcmtitle='Category:'+cat,gcmtype='file',gcmlimit=50,gcmsort='timestamp',gcmdir=d,prop='imageinfo',iiprop='url|extmetadata|mime',iiurlwidth=500,iiextmetadatafilter='Artist|LicenseShortName')
    for p in q.get('pages',{}).values():
        if 'imageinfo' not in p: continue
        i=p['imageinfo'][0]
        if i['mime']!='image/jpeg': continue
        m=i.get('extmetadata',{})
        out.setdefault(p['title'],dict(label=label,cat=cat,thumb=i['thumburl'],page=i['descriptionurl'],artist=m.get('Artist',{}).get('value',''),lic=m.get('LicenseShortName',{}).get('value','')))
def pull(out):
    os.makedirs('raw',exist_ok=True)
    for t,x in out.items():
        x['id']=hashlib.md5(t.encode()).hexdigest()[:10]; p=f"raw/{x['id']}.jpg"
        if os.path.exists(p): continue
        for k in range(4):
            try:
                r=urllib.request.Request(x['thumb'],headers={'User-Agent':'smoke-research-script/1.0'})
                open(p,'wb').write(urllib.request.urlopen(r,timeout=30).read()); time.sleep(.35); break
            except urllib.error.HTTPError as e:
                if e.code==404: break
                time.sleep(6*(k+1))
            except Exception: time.sleep(3)
def save(l,o): json.dump(o,open(f'list_{l}.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
s=load('steam'); pull(s); save('steam',s); print('steam',len(s),flush=True)
for l,cs in SRC.items():
    o=load(l)
    for c in cs:
        subs=[x['title'][9:] for x in api(list='categorymembers',cmtitle='Category:'+c,cmtype='subcat',cmlimit=6).get('categorymembers',[])] if 'by country' in c else [c]
        for y in subs:
            for d in ('asc','desc'): files(y,l,o,d)
        print(l,c,len(o),flush=True)
    pull(o); save(l,o); print('готово',l,len(o),len(os.listdir('raw')),flush=True)
