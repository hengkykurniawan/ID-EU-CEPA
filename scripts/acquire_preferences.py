#!/usr/bin/env python3
"""Rebuild the observed Eurostat tariff-preference extracts, without inferring duty rates."""
import argparse, csv, ctypes as C, ctypes.util, hashlib, io, json, shutil, subprocess, tempfile
from collections import defaultdict, Counter
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from urllib.request import urlretrieve

MEMBERS = set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split())
BASE = 'https://ec.europa.eu/eurostat/api/dissemination/files?file=comext/COMEXT_DATA/PREFERENCES/'
PERIODS = ['202552', '202610']
CN_SOURCE = 'https://ec.europa.eu/eurostat/api/dissemination/files?file=comext/COMEXT_METADATA/CLASSIFICATIONS_AND_RELATIONS/CLASSIFICATIONS/ENGLISH/CN.txt'
# 202552 is the annual aggregate: never sum it with monthly 2025 files.


def unpack(archive, target):
    if shutil.which('7z'):
        with target.open('wb') as out:
            subprocess.run(['7z', 'x', '-so', str(archive)], stdout=out, check=True)
        return
    lib = C.CDLL(ctypes.util.find_library('archive') or 'libarchive.so.13')
    P = C.c_void_p
    for name, result, args in [
        ('archive_read_new', P, []), ('archive_read_support_filter_all', C.c_int, [P]),
        ('archive_read_support_format_7zip', C.c_int, [P]), ('archive_read_open_filename', C.c_int, [P,C.c_char_p,C.c_size_t]),
        ('archive_read_next_header', C.c_int, [P,C.POINTER(P)]), ('archive_read_data', C.c_ssize_t, [P,P,C.c_size_t]),
        ('archive_read_free', C.c_int, [P])]:
        f = getattr(lib, name); f.restype=result; f.argtypes=args
    a = lib.archive_read_new()
    try:
        lib.archive_read_support_filter_all(a); lib.archive_read_support_format_7zip(a)
        if lib.archive_read_open_filename(a, str(archive).encode(), 10240) != 0: raise ValueError(f'Cannot open {archive}')
        entry = P()
        if lib.archive_read_next_header(a,C.byref(entry)) != 0: raise ValueError('Missing source file')
        buf = C.create_string_buffer(1024*1024)
        with target.open('wb') as out:
            while (n:=lib.archive_read_data(a,buf,len(buf)))>0: out.write(buf.raw[:n])
        if n<0: raise ValueError('Archive extraction failed')
    finally: lib.archive_read_free(a)


def build(period, archive, outdir, retrieved):
    src = BASE+archive.name
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    grouped = {r:defaultdict(int) for r in ['NL','EU27_2020']}
    reporters=set(); counts=Counter(); source_codes=Counter()
    raw_out = outdir/f'nl-{period}-source.csv'
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'source.csv'; unpack(archive,path)
        with path.open(encoding='utf-8-sig',newline='') as f, raw_out.open('w',encoding='utf-8',newline='') as g:
            reader=csv.DictReader(f); writer=csv.DictWriter(g,fieldnames=reader.fieldnames); writer.writeheader()
            for row in reader:
                if row['PARTNER']!='ID': continue
                rep=row['REPORTER']; source_codes[rep]+=1
                if rep not in MEMBERS: continue
                if row['PERIOD']!=period: raise ValueError('Unexpected reference period')
                reporters.add(rep); key=tuple(row[k] for k in ('PRODUCT','STAT_PROCEDURE','ELIGIBILITY','IMPORT_REGIME'))
                value=Decimal(row['VALUE_EUR']); grouped['EU27_2020'][key]+=value; counts['EU27_2020']+=1
                if rep=='NL':
                    grouped['NL'][key]+=value; counts['NL']+=1; writer.writerow(row)
    print(period,'reporter codes',source_codes,'member coverage',len(reporters))
    if reporters!=MEMBERS: raise ValueError(f'Missing EU members {MEMBERS-reporters}')
    meta=[]
    for scope, rows in grouped.items():
        totals=defaultdict(int); details=defaultdict(int)
        for (code,proc,elig,regime),v in rows.items():
            (totals if code=='TOTAL' else details)[(proc,elig,regime)]+=v
        if totals!=details:
            # Some vintages can have rounding/suppression differences; fail closed rather than mask.
            differences={str(k):details[k]-totals[k] for k in set(totals)|set(details) if details[k]!=totals[k]}
            if differences: raise ValueError(f'{scope} {period}: non-reconciling groups: {differences}')
        values=[[code,proc,elig,regime,int(v) if v==int(v) else float(v)] for (code,proc,elig,regime),v in sorted(rows.items())]
        filename=f'{scope.lower()}-{period}.json'; products={r[0] for r in values if r[0]!='TOTAL'}
        metadata={'reporter':scope,'period':period,'classification':'CN'+period[:4],'currency':'EUR','sourceUrl':src,'sha256':digest,'retrievedAt':retrieved,'sourceRecordCount':counts[scope],'cn8Count':sum(len(c)==8 and c.isdigit() for c in products),'specialCount':sum(not(len(c)==8 and c.isdigit()) for c in products),'reporters':sorted(reporters) if scope=='EU27_2020' else ['NL'],'dataFile':filename,'rawFile':raw_out.name if scope=='NL' else None}
        (outdir/filename).write_text(json.dumps({'metadata':metadata,'columns':['PRODUCT','STAT_PROCEDURE','ELIGIBILITY','IMPORT_REGIME','VALUE_EUR'],'records':values},separators=(',',':'))+'\n',encoding='utf-8')
        print(scope,period,metadata['cn8Count'],metadata['specialCount'],counts[scope],sum(totals.values()), 'regimes', sorted({(x[2],x[3]) for x in values}))
        meta.append(metadata)
    return meta

def build_labels(outdir, metadata, cnfile):
    data=cnfile.read_bytes(); text=data.decode('utf-8-sig')
    for year in sorted({p['period'][:4] for p in metadata}):
        codes={row[0] for meta in metadata if meta['period'].startswith(year) for row in json.loads((outdir/meta['dataFile']).read_text())['records'] if row[0]!='TOTAL'}
        ref=datetime(int(year),1,1); labels={}
        for line in text.splitlines():
            parts=line.split('\t',3)
            if len(parts)!=4 or parts[0] not in codes: continue
            code,start,end,description=parts
            if datetime.strptime(start,'%d/%m/%Y')<=ref<=datetime.strptime(end,'%d/%m/%Y'):
                if code in labels and labels[code]!=description: raise ValueError(f'Conflicting CN label {year} {code}')
                labels[code]=description
        if codes-labels.keys(): raise ValueError(f'Missing {year} CN labels: {codes-labels.keys()}')
        (outdir/f'labels-{year}.json').write_text(json.dumps(labels,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    return hashlib.sha256(data).hexdigest()

if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--cache',type=Path,default=Path('data/raw/preferences')); parser.add_argument('--output',type=Path,default=Path('public/data/preferences')); parser.add_argument('--period',action='append',choices=PERIODS); parser.add_argument('--retrieved-at',default=datetime.now(timezone.utc).isoformat()); args=parser.parse_args()
    args.cache.mkdir(parents=True,exist_ok=True); args.output.mkdir(parents=True,exist_ok=True)
    meta=[]
    for period in args.period or PERIODS:
        p=args.cache/f'tariff_{period}.7z'
        if not p.exists(): urlretrieve(BASE+p.name,p)
        meta.extend(build(period,p,args.output,args.retrieved_at))
    manifest={'dataset':'DS-059339','methodology':'https://ec.europa.eu/eurostat/documents/3859598/23178546/KS-01-26-012-EN-N.pdf/a502437f-c3d2-b1c8-df8b-95ed12e992a0?download=true#page=48','partitions':meta}
    cnfile=args.cache/'CN.txt'
    if not cnfile.exists(): urlretrieve(CN_SOURCE,cnfile)
    manifest.update(descriptionSource=CN_SOURCE,descriptionSha256=build_labels(args.output,meta,cnfile),descriptionValidity='Reference year validity checked against CN.txt date intervals.')
    (args.output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
