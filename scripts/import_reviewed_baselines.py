"""Import independently reviewed, exact-classification numeric tariff observations.
Usage: python scripts/import_reviewed_baselines.py reviewed.json YYYY-MM-DD
Input JSON array: jurisdiction, classification, code, regime, value, valid_from,
valid_to (null if open), source, legal_reference, review_status='verified',
origin ('ID' for GSP), source_sha256. Upstream reviewer is responsible for
TARIC subdivisions, conditions, exclusions and concordance. No inference.
"""
import json,sys,re,math
from datetime import date
from pathlib import Path
from collections import defaultdict
def main():
    source,as_of=sys.argv[1:]
    day=date.fromisoformat(as_of)
    observations=json.loads(Path(source).read_text())
    path=Path('public/data/observatory.json')
    data=json.loads(path.read_text())
    index=defaultdict(list)
    for o in observations:
        j=o['jurisdiction']; regime=o['regime']
        if j not in ('EU','ID') or regime not in ('mfn','gsp') or o['classification']!=({'EU':'CN2023','ID':'BTKI2022'}[j]):raise ValueError('Wrong classification or regime')
        if regime=='gsp' and (j!='EU' or o.get('origin')!='ID'):raise ValueError('Wrong GSP origin')
        if not re.fullmatch(r'\d{8}',o['code']) or not o['source'].startswith('https://') or not o['legal_reference'] or not re.fullmatch('[a-f0-9]{64}',o['source_sha256']) or o['review_status']!='verified':raise ValueError('Unverified observation')
        v=o['value']
        if isinstance(v,bool) or not isinstance(v,(int,float)) or not math.isfinite(v) or v<0:raise ValueError('Invalid rate')
        start=date.fromisoformat(o['valid_from']); end=date.fromisoformat(o['valid_to']) if o['valid_to'] else None
        if end and end<start:raise ValueError('Invalid validity interval')
        if start<=day and (end is None or day<=end):index[(j,o['classification'],o['code'],regime)].append(o)
    report=defaultdict(int)
    # A complete reviewed snapshot replaces the selected baseline view; preserve source input separately.
    for r in data['rows']:
        for regime in ('mfn','gsp'):
            candidates=index.get((r['jurisdiction'],r['classification'],r['code'],regime),[])
            if len(candidates)>1:raise ValueError('Ambiguous active rate: '+r['code'])
            if candidates:
                o=candidates[0];r[regime]={**o,'date':as_of};report[r['jurisdiction']+'_'+regime]+=1
            else:r[regime]=None
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(json.dumps(dict(report),indent=2))
if __name__=='__main__':main()
