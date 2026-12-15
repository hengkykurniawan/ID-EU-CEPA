"""Conservative screening of official TARIC exports, not a customs quotation.
Run from repo root: python scripts/acquire_taric_baselines.py
Outputs an evidence bundle; does NOT overwrite published data. The extract is a
snapshot, not an archive, so expired historical rates cannot be reconstructed
from its absence. Require exact CN code and identical independent inventory
descriptions before accepting a candidate for manual concordance review.
"""
import collections, datetime as dt, hashlib, io, json, re
from pathlib import Path
from urllib.request import Request, urlopen
from openpyxl import load_workbook

DAY=dt.date(2026,12,15)
OUT=Path('data/raw/baseline-review')
URLS={
'duties':'https://circabc.europa.eu/sd/a/6cc18be1-469d-4c12-b945-5b55811c6004/Duties%20Import%2001-99.xlsx',
'conditions':'https://circabc.europa.eu/sd/a/1fb0c347-df63-4a11-a550-70e90dbacd21/Measure%20conditions.xlsx',
'exclusions':'https://circabc.europa.eu/sd/a/c18f99c8-d1bf-400d-99a4-4fc9a0da51ec/Measure%20exclusions.xlsx',
'geography':'https://circabc.europa.eu/sd/a/ec687c93-56b5-4eb4-94da-f72433e7b1f6/Geographical%20areas%20composition.xlsx',
'cn2023':'https://sede.agenciatributaria.gob.es/static_files/Sede/Tema/Aduanas/Comercio_exterior/Nomenclaturas/2023/EstructuraNC_2023.xlsx',
'cn2026':'https://sede.agenciatributaria.gob.es/static_files/Sede/Tema/Aduanas/Comercio_exterior/Nomenclaturas/2026/CN2026_Structure.xlsx',
'btki2022':'https://jdih.kemenkeu.go.id/api/download/04d90736-33d5-4b72-92a3-0d2b7c6bb8bd/26~PMK.010~2022Per.pdf',
}
SUSPENDED={'01','02','04','05','15','25','26','27','44'}
def string(v):return str(v).strip() if v is not None else ''
def code(v,n=10):
    s=re.sub(r'\s+','',string(v))
    return s if re.fullmatch(r'\d{'+str(n)+'}',s) else ''
def date(v):
    if isinstance(v,dt.datetime):return v.date()
    if isinstance(v,dt.date):return v
    for fmt in ('%d-%m-%Y','%Y-%m-%d','%d/%m/%Y'):
        try:return dt.datetime.strptime(string(v),fmt).date()
        except ValueError:pass
    raise ValueError('Unrecognized date: '+str(v))
def active(start,end):
    return bool(start) and date(start)<=DAY and (not end or date(end)>=DAY)
def percentage(v):
    m=re.fullmatch(r'(\d+(?:[.,]\d+)?)\s*%',string(v))
    return float(m[1].replace(',','.')) if m else None
def records(raw,required):
    w=load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
    try:
        for s in w.worksheets:
            it=iter(s.values)
            for row in it:
                header=[string(x) for x in row]
                if set(required)<=set(header):
                    for vals in it:yield dict(zip(header,vals))
                    break
            else:continue
            return
        raise ValueError('Required TARIC headers absent: '+str(required))
    finally:w.close()
def inventory(raw):
    # Only use rows with exactly one eight-digit code and at least one
    # textual description. Retain all text fields to avoid guessing which
    # language or hierarchy column is authoritative. Ambiguous codes excluded.
    w=load_workbook(io.BytesIO(raw),read_only=True,data_only=True)
    result=collections.defaultdict(set)
    try:
        for sheet in w.worksheets:
            for row in sheet.values:
                codes={code(v,8) for v in row if code(v,8)}
                labels=tuple(' '.join(string(v).casefold().split()) for v in row
                             if isinstance(v,str) and re.search(r'[A-Za-zÀ-ÿ]{3}',v) and len(v)>5)
                if len(codes)==1 and labels:result[next(iter(codes))].add(labels)
    finally:w.close()
    if len(result)<8000:raise ValueError('CN inventory incomplete or unsupported schema: '+str(len(result)))
    return result
def measure_key(r):return tuple(string(r.get(k)) for k in ('Goods code','Add code','Order No.','Start date','Origin code','Meas. type code'))
def resolve(rows,keys):
    if not rows:return None,'no measure'
    # Never resolve conflicting values, alternative units, quotas or extra codes.
    vals={percentage(r['Duty']) for r in rows}
    if None in vals or len(vals)!=1:return None,'complex or conflicting duties'
    if any(string(r.get('Add code')) or string(r.get('Order No.')) for r in rows):return None,'additional code or quota'
    if any(measure_key(r) in keys for r in rows):return None,'measure conditions require review'
    return next(iter(vals)),None
def download(name):
    with urlopen(Request(URLS[name],headers={'User-Agent':'CEPA Observatory research/1.0'}),timeout=120) as res:
        raw=res.read();modified=res.headers.get('Last-Modified')
    suffix='.pdf' if name=='btki2022' else '.xlsx'
    if not raw.startswith(b'%PDF' if suffix=='.pdf' else b'PK'):raise ValueError('Unexpected response format')
    (OUT/(name+suffix)).write_bytes(raw)
    return raw,{'url':URLS[name],'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'lastModified':modified,'retrievedAt':dt.datetime.now(dt.timezone.utc).isoformat()}
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    audit={'asOf':DAY.isoformat(),'status':'review candidates only','sources':{},'errors':{},'coverage':{}}
    raw={}
    for name in URLS:
        try:raw[name],audit['sources'][name]=download(name)
        except Exception as e:audit['errors'][name]=str(e)
    candidates=[]
    try:
        cn23,cn26=inventory(raw['cn2023']),inventory(raw['cn2026'])
        identical={k for k in cn23.keys()&cn26.keys() if len(cn23[k])==1 and cn23[k]==cn26[k]}
        audit['coverage'].update(cn2023=len(cn23),cn2026=len(cn26),sameCodeAndLabels=len(identical))
        geo=list(records(raw['geography'],['Country group','Member country','Mbship start date','Mbship end date']))
        gsp_member=any(string(r['Country group'])=='2020' and string(r['Member country'])=='ID' and active(r['Mbship start date'],r['Mbship end date']) and active(r.get('Start date'),r.get('End date')) for r in geo)
        audit['gspMembershipConfirmed']=gsp_member
        if not gsp_member:raise ValueError('Indonesia GSP membership not confirmed by extract')
        conditions={measure_key(r) for r in records(raw['conditions'],['Goods code','Origin code','Meas. type code','Start date','End date']) if active(r['Start date'],r['End date'])}
        exclusions={measure_key(r) for r in records(raw['exclusions'],['Goods code','Origin code','Meas. type code','Start date','End date','Excluded country']) if string(r['Excluded country'])=='ID' and active(r['Start date'],r['End date'])}
        measures=collections.defaultdict(list);all_codes=collections.defaultdict(set)
        for row in records(raw['duties'],['Goods code','Start date','End date','Origin code','Meas. type code','Duty']):
            gc=code(row['Goods code'])
            if not gc or not active(row['Start date'],row['End date']):continue
            typ=string(row['Meas. type code']);origin=string(row['Origin code'])
            if (typ,origin) not in [('103','1011'),('142','2020'),('142','ID')]:continue
            all_codes[gc[:8]].add(gc)
            if measure_key(row) not in exclusions:measures[(gc,'mfn' if typ=='103' else 'gsp')].append(row)
        data=json.loads(Path('public/data/observatory.json').read_text())
        stats=collections.Counter()
        for r in data['rows']:
            if r['jurisdiction']!='EU':continue
            cn=r['code'];gc=cn+'00';stats['total']+=1
            if cn not in identical:stats['unmatched inventory']+=1;continue
            # Descendant-specific measures can change the rate. Do not collapse
            # TARIC10 into CN8 when any other measure-bearing suffix is present.
            if all_codes[cn]-{gc}:stats['TARIC subdivisions']+=1;continue
            mfn,mwhy=resolve(measures[(gc,'mfn')],conditions)
            gsp,gwhy=resolve(measures[(gc,'gsp')],conditions)
            if cn[:2] in SUSPENDED:gsp=None;gwhy='GSP section suspended'
            if mfn is None and gsp is None:stats['no simple exact measure']+=1;continue
            candidates.append({'code':cn,'jurisdiction':'EU','classification':'CN2023','sourceClassification':'CN2026','date':DAY.isoformat(),'mfn':mfn,'gsp':gsp,'mfnReview':mwhy,'gspReview':gwhy,'status':'official-source candidate; concordance and inherited measures pending','source':URLS['duties'],'sourceSha256':audit['sources']['duties']['sha256'],'legalReferences':sorted({string(x.get('Legal base')) for k in ('mfn','gsp') for x in measures[(gc,k)]})})
        audit['coverage'].update(stats)
        audit['coverage'].update(mfnCandidates=sum(x['mfn'] is not None for x in candidates),gspCandidates=sum(x['gsp'] is not None for x in candidates))
    except Exception as e:audit['errors']['extraction']=str(e)
    (OUT/'candidates.json').write_text(json.dumps(candidates,indent=2,ensure_ascii=False))
    (OUT/'audit.json').write_text(json.dumps(audit,indent=2,ensure_ascii=False))
    print(json.dumps(audit,indent=2))
    if not candidates:raise SystemExit('No verified-format candidates; inspect artifact audit.json')
if __name__=='__main__':main()
