"""Acquire CN2023 line-level COMEXT data and discover official TARIC extraction files.
Only returned official observations are merged. TARIC metadata is not interpreted as rates.
"""
import json,hashlib,subprocess,sys,io
from datetime import datetime,timezone
from pathlib import Path
from urllib.request import Request,urlopen
from report_quality import refresh_reports
ROOT=Path(__file__).resolve().parents[1];PUBLIC=ROOT/'public'/'data'

def main():
    path=PUBLIC/'observatory.json';data=json.loads(path.read_text(encoding='utf-8'))
    previous=list(data['trade']);report=[]
    staged=ROOT/'data'/'raw'/'line-trade'
    subprocess.run([sys.executable,str(ROOT/'scripts/acquire_trade.py'),'--products','all','--start','2023','--end','2023','--reporters','EU27_2020','NL','--output-dir',str(staged)],check=True)
    fresh=json.loads((staged/'trade-observations.json').read_text(encoding='utf-8'))
    if not isinstance(fresh,list):raise ValueError('COMEXT output must contain an observation array')
    lines=[r for r in fresh if len(r['code'])==8 and r['code'].isdigit() and r['classification']=='CN2023' and r['year']==2023]
    key=lambda r:tuple(r.get(c) for c in ['reporter','partner','direction','year','code','classification'])
    merged={key(r):r for r in previous};merged.update({key(r):r for r in lines});data['trade']=list(merged.values())
    (PUBLIC/'line-trade-acquisition.json').write_text((staged/'trade-acquisition.json').read_text(encoding='utf-8'),encoding='utf-8')
    for r in json.loads((PUBLIC/'line-trade-acquisition.json').read_text(encoding='utf-8')):
        if r['status']=='downloaded':
            source={'id':f'comext-cn2023-{r["reporter"]}-{r["flow"]}', 'title':f'COMEXT CN2023 · {r["reporter"]} · flow {r["flow"]}', **r}
            data['sources']=[s for s in data['sources'] if s['id']!=source['id']]+[source]
    folder='0e5f18c2-4b2f-42e9-aed4-dfe50ae1263b'
    for endpoint in [f'https://circabc.europa.eu/service/circabc/nodes/{folder}/children',f'https://circabc.europa.eu/service/circabc/node/{folder}/children']:
        audit={'url':endpoint,'checked_at':datetime.now(timezone.utc).isoformat()}
        try:
            with urlopen(Request(endpoint,headers={'User-Agent':'CEPA-Observatory/0.1','Accept':'application/json'}),timeout=45) as r:body=r.read()
            audit.update(bytes=len(body),sha256=hashlib.sha256(body).hexdigest(),response=json.loads(body),status='metadata acquired')
        except Exception as e:audit.update(status='failed',error=f'{type(e).__name__}: {e}')
        report.append(audit)
    # Official Commission extraction links, referenced by the TARIC public extraction service.
    extracts={
      'duties':'https://circabc.europa.eu/sd/a/6cc18be1-469d-4c12-b945-5b55811c6004/Duties%20Import%2001-99.xlsx',
      'conditions':'https://circabc.europa.eu/sd/a/1fb0c347-df63-4a11-a550-70e90dbacd21/Measure%20conditions.xlsx',
      'exclusions':'https://circabc.europa.eu/sd/a/c18f99c8-d1bf-400d-99a4-4fc9a0da51ec/Measure%20exclusions.xlsx',
      'geography':'https://circabc.europa.eu/sd/a/ec687c93-56b5-4eb4-94da-f72433e7b1f6/Geographical%20areas%20composition.xlsx',
    }
    for kind,url in extracts.items():
        audit={'kind':kind,'url':url,'checked_at':datetime.now(timezone.utc).isoformat(),'snapshot_date':None,'snapshot_note':'Extraction snapshot date not independently established; validity dates require filtering before rate use.'}
        try:
            from openpyxl import load_workbook
            with urlopen(Request(url,headers={'User-Agent':'CEPA-Observatory/0.1'}),timeout=90) as r:
                body=r.read();audit['last_modified']=r.headers.get('Last-Modified')
            if not body.startswith(b'PK'):raise ValueError('Not an XLSX response')
            raw=ROOT/'data'/'raw';raw.mkdir(parents=True,exist_ok=True);(raw/f'taric-{kind}.xlsx').write_bytes(body)
            workbook=load_workbook(io.BytesIO(body),read_only=True,data_only=True)
            audit.update(status='official XLSX acquired',bytes=len(body),sha256=hashlib.sha256(body).hexdigest(),sheets={s.title:{'rows':s.max_row,'sample':list(__import__('itertools').islice(s.values,8))} for s in workbook.worksheets})
            workbook.close()
        except Exception as e:audit.update(status='failed',error=f'{type(e).__name__}: {e}')
        report.append(audit)
    (PUBLIC/'taric-acquisition.json').write_text(json.dumps(report,ensure_ascii=False,indent=2,default=str),encoding='utf-8')
    if lines:
        data['limitations']=[s for s in data['limitations'] if 'No validated line-level COMEXT/BPS joins' not in s]
        data['limitations'].append('CN2023 COMEXT observations ingested for EU27 and Netherlands; only exact CN2023 EU-import matches are comparable. BPS and BTKI concordances remain unavailable.')
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    refresh_reports()
    print(json.dumps({'newCN2023Observations':len(lines),'totalObservations':len(data['trade']),'taricMetadata':[{'url':r['url'],'status':r['status'],'error':r.get('error')} for r in report]},indent=2))

if __name__=='__main__':main()
