"""Conservative full-schedule extraction of Council ST 11310/26 ADD 1–5.

Every leading CN8/BTKI8 occurrence becomes a row, including unparsable duties.
No numeric rate is inferred from a specific/compound duty or unknown category.
"""
import collections
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from acquire import RAW, PUBLIC, ROOT

CODE = re.compile(r'^\s*(\d{4}\s\d{2}\s\d{2}|\d{8})(?=\s)')
PARENT = re.compile(r'^\s*(\d{4}(?:\s\d{2})?)\s{2,}(.+)')
STAGE = re.compile(r'^(?:A|B3|B5|B7|C|D|X|B5\s+50|MOP\s+50|B3\(EP\)|C\(EP\)|TRQ[-\w /()]+)$')

def normal(s):
    return re.sub(r'\s+', ' ', s).strip()

def number(raw, jurisdiction):
    text = normal(raw).replace('%', '').strip()
    if not re.fullmatch(r'\d+(?:[.,]\d+)?', text):
        return None
    # Council EU uses decimal comma; Indonesia uses decimal point. No thousand stripping.
    if jurisdiction == 'ID' and ',' in text:
        return None
    return float(text.replace(',', '.'))

def extract_source(source):
    text = (RAW / (source['id'] + '.txt')).read_text(encoding='utf-8')
    jurisdiction = source['jurisdiction']
    rows, unresolved, contexts = [], [], {}
    current = None
    rate_col = stage_col = None
    occurrence_count = 0
    parts = re.split(r'=== PDF PAGE (\d+) ===', text)
    for i in range(1, len(parts), 2):
        page = int(parts[i]); lines = parts[i + 1].splitlines()
        header = next((line for line in lines if 'Base rate' in line and ('Staging' in line)), None)
        if header is None:
            continue
        # A table page must have a schedule header; quota prose is not a tariff line.
        rate_col = header.index('Base rate')
        stage_col = header.index('Staging')
        for line in lines:
            if not line.strip() or 'Base rate' in line or 'EU/ID/CEPA/' in line or line.strip() in ['category','HS 2022']:
                continue
            m = CODE.match(line)
            if m:
                if m.start(1)>12:
                    # Code references inside an indented description are not tariff lines.
                    if current:
                        current['description']=normal(current['description']+' '+line.strip())
                    continue
                occurrence_count += 1
                code = re.sub(r'\s', '', m.group(1))
                fields = re.split(r'\s{2,}', line[m.end():].strip())
                # Description / duty / stage [/note]. All raw strings remain available.
                stage_index = next((j for j in range(len(fields)-1, 0, -1) if STAGE.fullmatch(normal(fields[j]).upper())), None)
                if stage_index is not None and stage_index >= 2:
                    desc=fields[0]; duty=' '.join(fields[1:stage_index]); stage=re.sub(r'TRQ\s*-\s*','TRQ-',normal(fields[stage_index]).upper()); notes=' '.join(fields[stage_index+1:])
                    review='parsed'
                else:
                    # Preserve the source line for explicit review; never synthesize its fields.
                    desc=normal(line[m.end():]); duty=''; stage='UNRESOLVED'; notes='Unresolved table alignment'; review='review'
                current={
                    'id': jurisdiction + ':' + code, 'jurisdiction':jurisdiction, 'code':code,
                    'description':normal(desc), 'hierarchy':' · '.join(contexts[k] for k in sorted(contexts) if code.startswith(k)),
                    'classification':'CN2023' if jurisdiction=='EU' else 'BTKI2022',
                    'rawDuty':normal(duty),'base':number(duty,jurisdiction),'stage':stage,'mfn':None,'gsp':None,
                    'source':source['url'],'page':page,'review':review,'notes':normal(notes),
                }
                rows.append(current)
                if review=='review': unresolved.append({'code':code,'page':page,'raw':line})
                continue
            parent=PARENT.match(line)
            if parent:
                key=normal(parent.group(1)).replace(' ','')
                contexts={k:v for k,v in contexts.items() if len(k)<len(key) and key.startswith(k)}
                contexts[key]=normal(parent.group(2));current=None
                continue
            # Only append continuation text in description column. Heading labels start with '-'
            # or section/chapter text; they belong to the hierarchy, not the preceding product.
            if current:
                first=len(line)-len(line.lstrip())
                content=line.strip()
                if first < rate_col-20 and not content.startswith(('-', 'CHAPTER', 'SECTION', 'Tariff Line', 'HS 2022')) and not re.fullmatch(r'[IVX]+.*',content):
                    current['description']=normal(current['description']+' '+line[:rate_col-18])
                # Multiline raw duties cannot be safely reconstructed here. Flag them instead.
                tail=normal(line[rate_col-18:stage_col]) if len(line)>rate_col-18 else ''
                if tail and not content.startswith(('-', 'CHAPTER', 'SECTION')) and not CODE.match(line) and first>=rate_col-18:
                    current['review']='review';current['base']=None
                    current['notes']=normal(current['notes']+' Multiline duty: '+tail)
    return rows, {'source':source['id'],'occurrences':occurrence_count,'rows':len(rows),'unresolved':unresolved}

def main():
    previous_path=PUBLIC/'observatory.json'
    previous=json.loads(previous_path.read_text(encoding='utf-8')) if previous_path.exists() else {}
    acquisition=json.loads((PUBLIC/'acquisition.json').read_text(encoding='utf-8'))
    rows=[];audits=[]
    for s in acquisition:
        if s['id'] in [f'council-add-{i}' for i in range(1,6)] and s['status']=='downloaded':
            parsed,audit=extract_source(s);rows.extend(parsed);audits.append(audit)
    counts=collections.Counter(r['id'] for r in rows)
    duplicates=[k for k,v in counts.items() if v>1]
    # Repeated or split codes cannot enter a single-rate engine without manual adjudication.
    for r in rows:
        if r['id'] in duplicates:
            r['review']='review';r['notes']+=' Duplicate or split source code; manual review required.'
            r['id']+=f":p{r['page']}:{rows.index(r)}"
    limits=[
        'Full official Council PDFs acquired where reachable; extraction is automated and not independently certified.',
        'Official expected line counts and independent nomenclature reconciliation are pending.',
        'Historical GSP and current MFN observations are not ingested. Agreement base rates are not substitutes.',
        'Specific, compound, entry-price and TRQ duties remain raw; conditional duties are not converted to ad valorem equivalents.',
        'Product-specific origin rules require reading Annex 3-B; no automatic origin eligibility determination.',
        'No validated line-level COMEXT/BPS joins or classification concordances are currently published.',
        'Scenario years are relative to entry into force; no legal calendar start date is assumed.',
    ]
    coverage={j:{'expected':9755 if j=='EU' else None,'observed':sum(r['jurisdiction']==j for r in rows),'verified':False} for j in ['EU','ID']}
    clean_sources=[{k:v for k,v in s.items() if k!='sample'}|{'title':s['id']} for s in acquisition]
    source_ids={s['id'] for s in clean_sources}
    clean_sources.extend(s for s in previous.get('sources',[]) if s['id'] not in source_ids)
    # Trade observations carry their own classification/year. A tariff refresh must not erase them.
    # All previous schedule audit flags are intentionally discarded and rerun independently.
    limits.extend(s for s in previous.get('limitations',[]) if s.startswith('CN2023 COMEXT'))
    dataset={'schemaVersion':1,'generatedAt':datetime.now(timezone.utc).isoformat(),'status':'extracted-unverified',
             'rows':rows,'trade':previous.get('trade',[]),'sources':clean_sources,'coverage':coverage,'limitations':limits}
    (PUBLIC/'observatory.json').write_text(json.dumps(dataset,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    quality={'coverage':coverage,'duplicates':duplicates,'sources':audits,'reviewRows':sum(r['review']=='review' for r in rows),
             'nonAdValorem':sum(r['base'] is None for r in rows),'stageCounts':dict(collections.Counter(r['stage'] for r in rows)),
             'complete':False,'limitations':limits}
    (PUBLIC/'quality.json').write_text(json.dumps(quality,ensure_ascii=False,indent=2),encoding='utf-8')
    # Small review packet allows inspection without moving the whole multi-megabyte dataset.
    wanted=['09011100','09012100','15111000','18040000','64039998','87032370','22071000','01012100']
    diagnostics={'samples':[r for r in rows if r['code'] in wanted],
                 'reviewRows':[r for r in rows if r['review']=='review'],
                 'firstLast':{j:[r for r in rows if r['jurisdiction']==j][:2]+[r for r in rows if r['jurisdiction']==j][-2:] for j in ['EU','ID']}}
    (PUBLIC/'extraction-review.json').write_text(json.dumps(diagnostics,ensure_ascii=False,indent=2),encoding='utf-8')
    (ROOT/'DATA_QUALITY_REPORT.md').write_text('# Data quality and coverage\n\nGenerated '+dataset['generatedAt']+'\n\n**Release status: incomplete research preview.**\n\n'
        +'| Jurisdiction | Extracted tariff rows | Official expected count | Independently verified |\n|---|---:|---|---|\n'
        +'\n'.join(f'| {j} | {coverage[j]["observed"]} | Pending | No |' for j in coverage)
        +f'\n\nDuplicate/split codes: {len(duplicates)}. Rows requiring review: {quality["reviewRows"]}. Non-ad-valorem or unresolved base duties: {quality["nonAdValorem"]}.\n\n'
        +'\n'.join('- '+s for s in limits)+'\n\nSee `public/data/quality.json` for machine-readable source diagnostics and `public/data/acquisition.json` for PDF hashes and retrieval dates.\n',encoding='utf-8')
    print(json.dumps({k:v for k,v in quality.items() if k!='sources'},indent=2))

if __name__=='__main__':main()
