"""Recover audit PDFs when the short-lived Actions artifact is unavailable.

Only the exact SHA-256 version recorded with the extracted schedule is accepted.
"""
import concurrent.futures
import hashlib
import json
from urllib.request import Request, urlopen
from report_quality import ROOT, PUBLIC


def ensure(source):
    raw=ROOT/'data'/'raw';raw.mkdir(parents=True,exist_ok=True)
    path=raw/(source['id']+'.pdf')
    if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest()==source['sha256']:
        return
    with urlopen(Request(source['url'],headers={'User-Agent':'CEPA-Observatory/0.1'}),timeout=90) as r:
        body=r.read()
    if not body.startswith(b'%PDF') or hashlib.sha256(body).hexdigest()!=source['sha256']:
        raise ValueError('Official PDF version differs from extracted data: '+source['id'])
    path.write_bytes(body)


if __name__=='__main__':
    data=json.loads((PUBLIC/'observatory.json').read_text(encoding='utf-8'))
    sources=[next(s for s in data['sources'] if s['id']==f'council-add-{n}') for n in range(1,6)]
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(ensure,sources))
