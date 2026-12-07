"""Validate and merge dated official rates/trade inputs; fail on ambiguous joins.

Rates CSV headers: jurisdiction,code,classification,kind,value,date,source
Trade JSON: schema documented in DATA_DICTIONARY.md. No source-specific rate
scraper can safely replace checking TARIC conditions and product graduation.
"""
import argparse,csv,json,re
from datetime import date
from pathlib import Path

def merge_trade(previous, incoming):
    columns=['reporter','partner','direction','year','code','classification','currency']
    key=lambda r:tuple(r.get(c) for c in columns)
    merged={key(r):r for r in previous};seen=set()
    for r in incoming:
        k=key(r)
        if k in seen or r['year']<2015 or r['currency'] not in ['EUR','USD'] or not r['source'].startswith('https://'):
            raise ValueError('Invalid/duplicate trade observation')
        seen.add(k);merged[k]=r
    return list(merged.values())

def merge_rates(dataset,path):
    lookup={(r['jurisdiction'],r['code'],r['classification']):r for r in dataset['rows']}
    seen=set()
    for rate in csv.DictReader(Path(path).open(encoding='utf-8-sig',newline='')):
        key=(rate['jurisdiction'],rate['code'],rate['classification']);kind=rate['kind']
        if kind not in ['mfn','gsp'] or key not in lookup or (key,kind) in seen:raise ValueError('Ambiguous/unmatched rate: '+str(key))
        if kind=='gsp' and rate['jurisdiction']!='EU':raise ValueError('EU GSP cannot be applied to Indonesia import tariffs')
        seen.add((key,kind));value=float(rate['value']);date.fromisoformat(rate['date'])
        if value<0 or value!=value or value==float('inf') or not rate['source'].startswith('https://'):raise ValueError('Invalid rate/provenance')
        lookup[key][kind]={'value':value,'date':rate['date'],'source':rate['source']}
    return len(seen)

def main():
    p=argparse.ArgumentParser();p.add_argument('--dataset',default='public/data/observatory.json');p.add_argument('--rates');p.add_argument('--trade');a=p.parse_args()
    path=Path(a.dataset);dataset=json.loads(path.read_text(encoding='utf-8'))
    if a.rates:print('Merged dated rates:',merge_rates(dataset,a.rates))
    if a.trade:
        rows=json.loads(Path(a.trade).read_text(encoding='utf-8'))
        dataset['trade']=merge_trade(dataset.get('trade',[]),rows)
    path.write_text(json.dumps(dataset,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print('Enrichment staged. Run node scripts/validate.mjs before publishing; certification flags unchanged.')

if __name__=='__main__':main()
