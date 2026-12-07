"""Download official sources, preserving bytes, hashes, dates and extraction diagnostics.

Network failures are recorded, never converted into empty 'complete' datasets.
Run with Python 3.12 and pypdf. Raw files stay outside the published site.
"""
from __future__ import annotations
import concurrent.futures
import hashlib
import json
from pathlib import Path
import urllib.request
from datetime import datetime, timezone
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data' / 'raw'
PUBLIC = ROOT / 'public' / 'data'
SOURCES = [
    {'id': f'council-add-{i}', 'url': f'https://data.consilium.europa.eu/doc/document/ST-11310-2026-ADD-{i}/en/pdf',
     'kind': 'schedule' if i < 6 else 'origin', 'jurisdiction': 'EU' if i < 4 else 'ID' if i < 6 else 'both'}
    for i in range(1, 7)
]
SOURCES += [
    {'id': 'ec-eu-schedule', 'url': 'https://circabc.europa.eu/sd/a/5cf18ebb-6767-4991-8e2e-8d500bc192d4/download', 'kind': 'schedule', 'jurisdiction': 'EU'},
    {'id': 'ec-id-schedule', 'url': 'https://circabc.europa.eu/sd/a/15b8b355-fb6a-45c2-8d1f-7c0335119724/download', 'kind': 'schedule', 'jurisdiction': 'ID'},
]

def acquire(source):
    result = {**source, 'retrieved_at': datetime.now(timezone.utc).isoformat()}
    try:
        req = urllib.request.Request(source['url'], headers={'User-Agent': 'CEPA-Observatory/0.1 (official public data research)'})
        with urllib.request.urlopen(req, timeout=90) as response:
            body = response.read()
            result.update(final_url=response.url, last_modified=response.headers.get('Last-Modified'), bytes=len(body))
        if not body.startswith(b'%PDF'):
            raise ValueError('Response is not a PDF; refusing to parse login or error HTML')
        path = RAW / (source['id'] + '.pdf')
        path.write_bytes(body)
        result['sha256'] = hashlib.sha256(body).hexdigest()
        reader = PdfReader(path)
        result['pages'] = len(reader.pages)
        texts = []
        for index, page in enumerate(reader.pages):
            texts.append(f'\n=== PDF PAGE {index + 1} ===\n' + page.extract_text(extraction_mode='layout'))
        text = '\n'.join(texts)
        (RAW / (source['id'] + '.txt')).write_text(text, encoding='utf-8')
        result.update(status='downloaded', sample=text[:30000])
    except Exception as exc:
        result.update(status='failed', error=f'{type(exc).__name__}: {exc}')
    print(source['id'], result['status'], result.get('pages', ''), flush=True)
    return result

def main():
    RAW.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(acquire, SOURCES))
    (PUBLIC / 'acquisition.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')

if __name__ == '__main__':
    main()
