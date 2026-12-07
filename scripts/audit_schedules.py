"""Independent PDF-engine inventory and source-page review. Never certifies legal applicability."""
import collections,hashlib,json,re
from pathlib import Path
import pymupdf
from datetime import datetime, timezone
from report_quality import refresh_reports, schedule_fingerprint

ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'public'/'data'
RAW=ROOT/'data'/'raw'
CODE=re.compile(r'^(?:\d{8}|\d{4}\s+\d{2}\s+\d{2})$')
SIMPLE=re.compile(r'(\d+(?:[.,]\d+)?)\s*%?\s+(TRQ-[A-Z]+(?:\s*/\s*B5)?|B5\s+50|MOP\s+50|B3|B5|B7|A|C|D|X)\s*\*?$',re.I)

def rate_checks(path,rows):
    lookup={(r['code'],r['page']):r for r in rows if r['base'] is not None}
    checked=set();mismatches=[]
    with pymupdf.open(path) as doc:
        for number,page in enumerate(doc,1):
            groups=collections.defaultdict(list)
            for w in page.get_text('words'):groups[round(w[1]/3)].append(w)
            for group in groups.values():
                group.sort(key=lambda w:w[0]);code=None
                for count in [1,3]:
                    s=' '.join(str(w[4]) for w in group[:count])
                    if CODE.fullmatch(s):code=s.replace(' ','');break
                row=lookup.get((code,number))
                if not row:continue
                match=SIMPLE.search(' '.join(str(w[4]) for w in group))
                if not match:continue
                rate=float(match.group(1).replace(',','.'));stage=re.sub(r'\s+',' ',match.group(2).upper())
                checked.add(row['id'])
                if rate!=row['base'] or stage!=row['stage']:
                    mismatches.append({'id':row['id'],'page':number,'pdfBase':rate,'storedBase':row['base'],'pdfStage':stage,'storedStage':row['stage']})
    return {'eligibleSimpleRows':len(lookup),'independentlyCompared':len(checked),'uncompared':len(lookup)-len(checked),'mismatches':mismatches,'passedComparedRows':not mismatches}

def inventory(path):
    result=[]
    with pymupdf.open(path) as doc:
        for number,page in enumerate(doc,1):
            text=re.sub(r'\s+',' ',page.get_text())
            if 'Base rate' not in text or 'Staging' not in text:continue
            words=page.get_text('words')
            # Tariff numbers occupy the leftmost column. Description references sit farther right.
            groups=collections.defaultdict(list)
            for w in words:
                groups[round(w[1]/3)].append(w)
            candidates=[]
            for group in groups.values():
                group.sort(key=lambda w:w[0])
                for count in [1,3]:
                    s=' '.join(str(w[4]) for w in group[:count])
                    if CODE.fullmatch(s):
                        candidates.append((s.replace(' ',''),number,group[0][0]));break
            if candidates:
                left=min(c[2] for c in candidates)
                result.extend((code,num) for code,num,x in candidates if abs(x-left)<5)
    return result

def main():
    path=PUBLIC/'observatory.json';data=json.loads(path.read_text(encoding='utf-8'))
    audits=[];rates=[];repairs=list(data.get('checks',{}).get('reviewRepairs',[]))
    for n in range(1,6):
        pdf=RAW/f'council-add-{n}.pdf';jur='EU' if n<4 else 'ID'
        source=f'https://data.consilium.europa.eu/doc/document/ST-11310-2026-ADD-{n}/en/pdf'
        metadata=next((s for s in data['sources'] if s['id']==f'council-add-{n}'),{})
        digest=hashlib.sha256(pdf.read_bytes()).hexdigest()
        if digest!=metadata.get('sha256'):raise ValueError(f'PDF hash mismatch: {n}; refusing to audit a different source version')
        actual=inventory(pdf);expected=[(r['code'],r['page']) for r in data['rows'] if r['source']==source]
        rates.append({'source':source,**rate_checks(pdf,[r for r in data['rows'] if r['source']==source])})
        missing=sorted(set(actual)-set(expected));extra=sorted(set(expected)-set(actual))
        if not actual and expected:
            with pymupdf.open(pdf) as debug:
                first=debug[expected[0][1]-1]
                print('INVENTORY DIAGNOSTIC',n,repr(first.get_text()[:1000]),first.get_text('words')[:30],flush=True)
        audits.append({'source':source,'jurisdiction':jur,'engine':'PyMuPDF 1.26.5','sha256':digest,'pdfLines':len(actual),'datasetLines':len(expected),'missing':missing,'extra':extra,'passed':not missing and not extra and len(actual)==len(expected)})
        with pymupdf.open(pdf) as doc:
            for row in [r for r in data['rows'] if r['source']==source and r['review']=='review']:
                page=doc[row['page']-1];text=page.get_text();tail=re.search(r'Multiline duty: (.+)',row['notes'])
                if not tail:continue
                suffix=tail.group(1).strip()
                # Resolve only known continuation cases with explicit PDF evidence.
                if suffix not in ['16,5 EUR/100 kg','7 EUR/100 kg)','6,9 EUR/100 kg)','/liter','/minute']:continue
                compact=lambda s:re.sub(r'\s+','',s)
                if compact(suffix) not in compact(text):continue
                before=row['rawDuty'];row['rawDuty']=(before+' '+suffix).strip()
                row['notes']=re.sub(r'\s*Multiline duty: .+','',row['notes']).strip()
                row['review']='parsed'
                row['reviewEvidence']={'engine':'PyMuPDF','page':row['page'],'sha256':digest,'method':'Known duty continuation confirmed in source page text; base remains non-ad-valorem'}
                repairs.append({'id':row['id'],'before':before,'after':row['rawDuty'],'page':row['page'],'source':source})
    for jur in ['EU','ID']:
        subset=[a for a in audits if a['jurisdiction']==jur]
        data['coverage'][jur]['extractionVerified']=all(a['passed'] for a in subset)
        data['coverage'][jur]['sourceLineCount']=sum(a['pdfLines'] for a in subset)
    data['checks']={'checkedAt':datetime.now(timezone.utc).isoformat(),'pdfInventory':{'passed':all(a['passed'] for a in audits),'method':'Independent PyMuPDF code/page inventory versus pypdf extraction','sources':audits},'simpleRatesAndStages':rates,'reviewRows':sum(r['review']=='review' for r in data['rows']),'reviewRepairs':repairs,'legalApplicabilityVerified':False}
    data['checks']['scheduleSha256']=schedule_fingerprint(data['rows'])
    data['limitations']=[s for s in data['limitations'] if 'Official expected line counts' not in s]
    data['limitations']=list(dict.fromkeys(data['limitations']+['PDF inventory is checked independently; external CN/BTKI code-list reconciliation and legal applicability remain separate checks.']))
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    report={'checks':data['checks'],'coverage':data['coverage'],'complete':False}
    (PUBLIC/'validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    quality=json.loads((PUBLIC/'quality.json').read_text(encoding='utf-8'));quality.update(coverage=data['coverage'],reviewRows=data['checks']['reviewRows'],checks=data['checks'])
    (PUBLIC/'quality.json').write_text(json.dumps(quality,ensure_ascii=False,indent=2),encoding='utf-8')
    (PUBLIC/'extraction-review.json').write_text(json.dumps({'repairs':repairs,'reviewRows':[r for r in data['rows'] if r['review']=='review']},ensure_ascii=False,indent=2),encoding='utf-8')
    (ROOT/'DATA_QUALITY_REPORT.md').write_text('# Data quality and coverage\n\n**Research preview: legal and external nomenclature verification remain incomplete.**\n\n| Jurisdiction | Dataset lines | Independently counted PDF lines | PDF inventory passed |\n|---|---:|---:|---|\n'+'\n'.join(f'| {j} | {c["observed"]} | {c["sourceLineCount"]} | {c["extractionVerified"]} |' for j,c in data['coverage'].items())+f'\n\nReviewed duty continuations repaired: {len(repairs)}. Remaining flagged rows: {data["checks"]["reviewRows"]}.\n\n'+'\n'.join('- '+s for s in data['limitations'])+'\n\nMachine-readable evidence: public/data/validation.json.\n',encoding='utf-8')
    refresh_reports()
    print(json.dumps({'sources':audits,'repairs':repairs,'remainingReviewRows':data['checks']['reviewRows']},indent=2))
    if not all(a['passed'] for a in audits) or any(r['mismatches'] or r['uncompared'] for r in rates):
        raise ValueError('Independent inventory or simple-rate/staging check failed; publication blocked')

if __name__=='__main__':main()
