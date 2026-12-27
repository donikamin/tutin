import json,urllib.request,urllib.parse,urllib.error,time
def api(**k):
    k.update(action='query',format='json',maxlag=5)
    for t in range(6):
        try:
            r=urllib.request.Request('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(k),headers={'User-Agent':'smoke-research-script/1.0'})
            j=json.load(urllib.request.urlopen(r,timeout=30)); time.sleep(1.5)
            if 'query' in j: return j['query']
        except urllib.error.HTTPError as e: pass
        time.sleep(8*(t+1))
    return {}
if __name__=='__main__':
    for c in ['Black smoke and white smoke','Smoking factory chimneys','Cooling towers','Steam clouds','Air pollution']:
        q=api(list='categorymembers',cmtitle='Category:'+c,cmtype='subcat',cmlimit=80).get('categorymembers',[])
        print('##',c,'|',' ; '.join(x['title'][9:] for x in q),flush=True)
    for s in ['smoke chimney','steam cooling tower','smokestack emission','industrial smoke','steam power plant plume','factory chimney']:
        q=api(list='search',srsearch=s,srnamespace=14,srlimit=25).get('search',[])
        print('??',s,'|',' ; '.join(x['title'][9:] for x in q),flush=True)
