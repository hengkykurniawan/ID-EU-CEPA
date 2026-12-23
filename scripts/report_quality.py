"""One report derived from the exact published dataset, shared by every update path."""
import collections
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'public' / 'data'


def schedule_fingerprint(rows):
    fields = ['id', 'code', 'jurisdiction', 'classification', 'rawDuty', 'base',
              'stage', 'source', 'page', 'review', 'description', 'hierarchy', 'notes']
    projection = []
    for row in sorted(rows, key=lambda r: r['id']):
        projection.append([None if row.get(k) is None else
                           format(row[k], '.8f') if k == 'base' else str(row[k])
                           for k in fields])
    return hashlib.sha256(json.dumps(projection, ensure_ascii=False,
                                    separators=(',', ':')).encode()).hexdigest()


def refresh_reports():
    path = PUBLIC / 'observatory.json'
    data = json.loads(path.read_text(encoding='utf-8'))
    rows = data['rows']; checks = data.get('checks', {})
    if checks.get('pdfInventory', {}).get('passed'):
        if checks.get('scheduleSha256') != schedule_fingerprint(rows):
            raise ValueError('Schedule changed after PDF audit; rerun audit_schedules.py')
    eu = [r for r in rows if r['jurisdiction'] == 'EU']
    coverage = {
        'tariffLines': len(rows),
        'historicalMfn2023Numeric': sum(r.get('mfn2023') is not None for r in rows),
        'currentMfnNumeric': sum(r.get('mfn') is not None for r in rows),
        'historicalEuGspNumeric': sum(r.get('gsp') is not None for r in eu),
        'euTariffLines': len(eu),
        'trade8DigitObservations': sum(len(r['code']) == 8 and r['code'].isdigit() for r in data['trade']),
        'trade8DigitPartitions': sorted({f"{r['reporter']} / {r['direction']} / {r['year']} / {r['classification']}"
                                        for r in data['trade'] if len(r['code']) == 8 and r['code'].isdigit()}),
    }
    data['limitations'] = list(dict.fromkeys(data['limitations']))
    if coverage['trade8DigitObservations']:
        data['limitations'] = [s for s in data['limitations'] if 'No validated line-level COMEXT/BPS joins' not in s]
    data['limitations'] = [s for s in data['limitations'] if 'no legal calendar start date is assumed' not in s]
    data['limitations'].append('CEPA provisional application begins 1 January 2027 (Council ST 16330/26); Year 0 is 2027. Scheduled rates are not certified transaction quotes.')
    data['limitations'] = list(dict.fromkeys(data['limitations']))
    quality_path = PUBLIC / 'quality.json'
    quality = json.loads(quality_path.read_text(encoding='utf-8')) if quality_path.exists() else {}
    ids = collections.Counter(r['id'] for r in rows)
    quality.update(coverage=data['coverage'], checks=checks, comparisonCoverage=coverage,
                   duplicates=[k for k, count in ids.items() if count > 1],
                   reviewRows=sum(r['review'] == 'review' for r in rows),
                   nonAdValorem=sum(r['base'] is None for r in rows),
                   stageCounts=dict(collections.Counter(r['stage'] for r in rows)),
                   complete=False, limitations=data['limitations'])
    pref = PUBLIC / 'preferences' / 'manifest.json'
    if pref.exists():
        quality['observedPreferenceUsage'] = json.loads(pref.read_text(encoding='utf-8'))
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    quality_path.write_text(json.dumps(quality, ensure_ascii=False, indent=2), encoding='utf-8')
    passed = checks.get('pdfInventory', {}).get('passed', False)
    rates = checks.get('simpleRatesAndStages', [])
    matched = sum(r['independentlyCompared'] for r in rates)
    eligible = sum(r['eligibleSimpleRows'] for r in rates)
    report = '# Data quality and coverage\n\n**Research preview; comparison coverage remains incomplete.**\n\n'
    report += f'Independent PDF code/page inventory: {"passed" if passed else "pending"}.\n\n'
    report += '| Jurisdiction | Available tariff lines | Independently counted PDF lines |\n|---|---:|---:|\n'
    report += '\n'.join(f'| {j} | {c["observed"]} | {c.get("sourceLineCount", "Pending")} |'
                        for j, c in data['coverage'].items())
    report += f'\n\nSimple base-rate and staging comparisons: {matched:,}/{eligible:,}; mismatches: {sum(len(r["mismatches"]) for r in rates)}. '
    report += f'Extraction review flags: {quality["reviewRows"]}. Specific/compound/unresolved numeric bases: {quality["nonAdValorem"]:,}; these are not treated as zero.\n\n'
    report += '| Comparison input | Available |\n|---|---:|\n'
    report += f'| Independent MFN snapshot, 1 Jan 2023 | {coverage["historicalMfn2023Numeric"]}/{len(rows)} |\n'
    report += f'| Dated numeric MFN rates | {coverage["currentMfnNumeric"]}/{len(rows)} |\n'
    report += f'| Dated historical EU GSP rates | {coverage["historicalEuGspNumeric"]}/{len(eu)} |\n'
    report += f'| Eight-digit trade observations | {coverage["trade8DigitObservations"]} |\n\n'
    report += 'Trade partitions: '+('; '.join(coverage['trade8DigitPartitions']) or 'none')+'.\n\n'
    report += 'PDF extraction checks do not certify legal applicability, external nomenclature equivalence, origin eligibility, or a customs quote.\n\n'
    report += '\n'.join('- '+s for s in data['limitations'])
    report += '\n\nEvidence: `public/data/quality.json`, `public/data/validation.json`, `public/data/line-trade-acquisition.json`, `public/data/taric-acquisition.json`.\n'
    (ROOT / 'DATA_QUALITY_REPORT.md').write_text(report, encoding='utf-8')
    return quality


if __name__ == '__main__':
    q = refresh_reports()
    print(json.dumps(q['comparisonCoverage'], indent=2))
