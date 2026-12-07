"""Reproducible COMEXT JSON-stat requests with provenance and failure reports.

Default: EU27 and NL total goods, 2015–2025. --products all requests all
product codes; these can be large and are never automatically concorded.
No BPS observations are imputed from Eurostat mirror flows.
"""
import argparse
import concurrent.futures
import hashlib
import gzip
import itertools
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'public'/'data'
API='https://ec.europa.eu/eurostat/api/comext/dissemination/statistics/1.0/data/DS-045409'
MEMBERS=['EU27_2020','AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','EL','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE']

def decode(data, source):
    if data.get('class')!='dataset' or not data.get('id') or not data.get('dimension'):
        raise ValueError('Not a synchronous JSON-stat dataset; inspect API error or async job')
    dims=data['id'];sizes=data['size'];codes={}
    for dim in dims:
        idx=data['dimension'][dim]['category']['index']
        codes[dim]=[k for k,v in sorted(idx.items(),key=lambda kv:kv[1])] if isinstance(idx,dict) else idx
    values=data.get('value',{});observations=[]
    for coordinates in itertools.product(*(range(s) for s in sizes)):
        offset=0
        for coordinate,size in zip(coordinates,sizes):offset=offset*size+coordinate
        value=values.get(str(offset)) if isinstance(values,dict) else values[offset] if offset<len(values) else None
        if value is None:continue
        d={dim:codes[dim][coordinate] for dim,coordinate in zip(dims,coordinates)}
        if d.get('indicators')!='VALUE_IN_EUROS':raise ValueError('Unverified value unit: '+str(d.get('indicators')))
        if not isinstance(value,(int,float)) or value<0:raise ValueError('Invalid trade value')
        year=int(d.get('time','0')[:4]);flow=d.get('flow');product=d.get('product','TOTAL')
        observations.append({'reporter':d.get('reporter'),'partner':d.get('partner'),
            'direction':'ID-EU' if flow=='1' else 'EU-ID' if flow=='2' else 'UNRESOLVED',
            'year':year,'code':product,'classification':f'CN{year}' if product.isdigit() and len(product)==8 else 'AGGREGATE',
            'value':value,'currency':'EUR','source':source})
    return observations

def request_one(task):
    reporter,flow,args=task
    params={'lang':'EN','freq':'A','reporter':reporter,'partner':'ID','flow':flow,'indicators':'VALUE_IN_EUROS','sinceTimePeriod':str(args.start),'untilTimePeriod':str(args.end)}
    if args.products!='all':params['product']=args.products
    url=API+'?'+urlencode(params)
    audit={'url':url,'reporter':reporter,'flow':flow,'retrieved_at':datetime.now(timezone.utc).isoformat()}
    try:
        with urlopen(Request(url,headers={'User-Agent':'CEPA-Observatory/0.1'}),timeout=120) as r:body=r.read()
        audit['sha256']=hashlib.sha256(body).hexdigest()
        raw=ROOT/'data'/'raw';raw.mkdir(parents=True,exist_ok=True)
        (raw/f'comext-{reporter}-{flow}-{args.start}-{args.end}-{args.products}.json.gz').write_bytes(gzip.compress(body,mtime=0))
        data=json.loads(body);observations=decode(data,url)
        audit.update(status='downloaded',observations=len(observations),dimensions=data.get('id'),updated=data.get('updated'))
        return observations,audit
    except Exception as exc:
        audit.update(status='failed',error=f'{type(exc).__name__}: {exc}');return [],audit

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--reporters',nargs='+',default=MEMBERS);parser.add_argument('--start',type=int,default=2015);parser.add_argument('--end',type=int,default=2025);parser.add_argument('--products',default='TOTAL');parser.add_argument('--output-dir',type=Path,default=PUBLIC);args=parser.parse_args()
    args.output_dir.mkdir(parents=True,exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(request_one,[(r,f,args) for r in args.reporters for f in ['1','2']]))
    rows=[row for obs,_ in results for row in obs];audits=[audit for _,audit in results]
    (args.output_dir/'trade-observations.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf-8')
    (args.output_dir/'trade-acquisition.json').write_text(json.dumps(audits,indent=2),encoding='utf-8')
    for audit in audits:print(audit)
    print('Staged observations:',len(rows),'Automatic tariff joins: none. Validate dimensions, units and classifications before enrichment.')

if __name__=='__main__':main()
