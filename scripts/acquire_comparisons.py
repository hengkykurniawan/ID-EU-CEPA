"""Acquire CN2023 line-level COMEXT data and discover official TARIC extraction files.
Only returned official observations are merged. TARIC metadata is not interpreted as rates.
"""
import json,hashlib,subprocess,sys
from datetime import datetime,timezone
from pathlib import Path
from urllib.request import Request,urlopen
ROOT=Path(__file__).resolve().parents[1];PUBLIC=ROOT/'public'/'data'

def main():
    path=PUBLIC/'observatory.json';data=json.loads(path.read_text(encoding='utf-8'))
    previous=list(data['trade']);report=[]
    subprocess.run([sys.executable,str(ROOT/'scripts/acquire_trade.py'),'--products','all','--start','2023','--end','2023','--reporters','EU27_2020','NL'],check=True)
    fresh=json.loads((PUBLIC/'trade-observations.json').read_text(encoding='utf-8'))
    if not isinstance(fresh,list):raise ValueError('COMEXT output must contain an observation array')
    lines=[r for r in fresh if len(r['code'])==8 and r['code'].isdigit() and r['classification']=='CN2023' and r['year']==2023]
    key=lambda r:tuple(r.get(c) for c in ['reporter','partner','direction','year','code','classification'])
    merged={key(r):r for r in previous};merged.update({key(r):r for r in lines});data['trade']=list(merged.values())
    (PUBLIC/'line-trade-acquisition.json').write_text((PUBLIC/'trade-acquisition.json').read_text(encoding='utf-8'),encoding='utf-8')
    folder='0e5f18c2-4b2f-42e9-aed4-dfe50ae1263b'
    for endpoint in [f'https://circabc.europa.eu/service/circabc/nodes/{folder}/children',f'https://circabc.europa.eu/service/circabc/node/{folder}/children']:
        audit={'url':endpoint,'checked_at':datetime.now(timezone.utc).isoformat()}
        try:
            with urlopen(Request(endpoint,headers={'User-Agent':'CEPA-Observatory/0.1','Accept':'application/json'}),timeout=45) as r:body=r.read()
            audit.update(bytes=len(body),sha256=hashlib.sha256(body).hexdigest(),response=json.loads(body),status='metadata acquired')
        except Exception as e:audit.update(status='failed',error=f'{type(e).__name__}: {e}')
        report.append(audit)
    (PUBLIC/'taric-acquisition.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    if lines:
        data['limitations']=[s for s in data['limitations'] if 'No validated line-level COMEXT/BPS joins' not in s]
        data['limitations'].append('CN2023 COMEXT observations ingested for EU27 and Netherlands; only exact CN2023 EU-import matches are comparable. BPS and BTKI concordances remain unavailable.')
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(json.dumps({'newCN2023Observations':len(lines),'totalObservations':len(data['trade']),'taricMetadata':[{'url':r['url'],'status':r['status'],'error':r.get('error')} for r in report]},indent=2))

if __name__=='__main__':main()
