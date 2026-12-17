"""Independent historical Indonesian MFN observations, never copied from CEPA.
Source: PMK 26/PMK.010/2022, Annex III, in force 2022-04-01.
Snapshot: 2023-01-01. No claim about current MFN after amendments.
"""
import collections
import hashlib
import json
import re
import sys
import urllib.request
from pathlib import Path
import fitz

URL = "https://jdih.kemenkeu.go.id/api/download/04d90736-33d5-4b72-92a3-0d2b7c6bb8bd/26~PMK.010~2022Per.pdf"
SHA256 = "ae0caa3d9f49fbdd3378af0ff4cbf84350cfe29f28ef767d07e2a063bf5e1fd6"
DATE = "2023-01-01"
ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public" / "data"

def acquire(path):
    if path.exists():
        raw = path.read_bytes()
    else:
        request = urllib.request.Request(URL, headers={"User-Agent":"CEPA Observatory research/1.0"})
        with urllib.request.urlopen(request, timeout=90) as response:
            raw = response.read()
        if hashlib.sha256(raw).hexdigest() != SHA256:
            raise ValueError("Unexpected PMK PDF checksum; review source edition")
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(raw)
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("Unexpected PMK PDF checksum; review source edition")
    return raw

def extract(raw):
    entries = []
    with fitz.open(stream=raw, filetype="pdf") as doc:
        if len(doc) != 673:
            raise ValueError("Unexpected PMK page count")
        for i in range(229, len(doc)):
            words = doc[i].get_text("words")
            codes = [w for w in words if 95 < w[0] < 180 and re.fullmatch(r"\d{4}\.\d{2}\.\d{2}", w[4])]
            for w in codes:
                x, y = w[:2]
                serial = [v for v in words if 45 < v[0] < x-15 and abs(v[1]-y)<4 and re.fullmatch(r"\d{1,5}",v[4])]
                rates = [v for v in words if v[0]>440 and abs(v[1]-y)<4 and re.fullmatch(r"\d+(?:[,.]\d+)?%",v[4])]
                if len(serial)==1:
                    n=int(serial[0][4])
                    rate=float(rates[0][4][:-1].replace(",",".")) if len(rates)==1 else None
                    entries.append((n,w[4].replace(".",""),rate,i+1))
    by_code=collections.Counter(e[1] for e in entries)
    by_serial=collections.Counter(e[0] for e in entries)
    # OCR uncertainties, ambiguous row identifiers, and compound duties remain missing.
    clean={c:(v,p,n) for n,c,v,p in entries if v is not None and by_code[c]==1 and by_serial[n]==1 and 1<=n<=11552}
    return entries, clean

def main():
    source=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/"data"/"raw"/"btki2022.pdf"
    entries,clean=extract(acquire(source))
    target=PUBLIC/"observatory.json"
    data=json.loads(target.read_text(encoding="utf-8"))
    rows=[r for r in data["rows"] if r["jurisdiction"]=="ID" and r["classification"]=="BTKI2022"]
    discrepancies=[]
    matched=0
    for row in rows:
        row.pop("mfn2023",None)
        found=clean.get(row["code"])
        if found is None:
            continue
        rate,page,serial=found
        row["mfn2023"]={"value":rate,"date":DATE,"source":URL+"#page="+str(page),"status":"official-historical-mfn","sourceSha256":SHA256,"page":page,"serial":serial}
        matched+=1
        if row["base"]!=rate:
            discrepancies.append({"code":row["code"],"agreementBase":row["base"],"independentMfn":rate,"page":page})
    # Fail closed if source layout or reconciliation unexpectedly changes.
    if len(rows)!=11419 or matched!=11054:
        raise ValueError(f"Unexpected historical match count: {matched}/{len(rows)}")
    if any(d["agreementBase"] is not None for d in discrepancies):
        raise ValueError("Numeric agreement base differs from official 2023 MFN; review source")
    audit={"date":DATE,"source":URL,"sha256":SHA256,"sourcePages":673,"serialRange":11552,"extractedRows":len(entries),"unambiguousNumericSourceRows":len(clean),"cepaIndonesiaRows":len(rows),"matchedNumeric":matched,"unresolved":len(rows)-matched,"differences":discrepancies,"scope":"Statutory historical MFN, not 2026 MFN; no transaction-level effective duties, tariff relief, or preference claim inferred."}
    data["historicalMfnAudit"]=audit
    note="Independent Indonesian statutory MFN, 1 Jan 2023: 11,054/11,419 BTKI2022 CEPA rows matched to PMK 26/PMK.010/2022 Annex III; 365 unresolved remain missing. This is not a current-rate snapshot."
    if note not in data["limitations"]:
        data["limitations"].append(note)
    data["sources"]=[s for s in data["sources"] if s.get("id")!="btki2022-mfn-2023"]+[{"id":"btki2022-mfn-2023","url":URL,"title":"Indonesia PMK 26/PMK.010/2022 — Annex III, MFN on 1 January 2023","status":"independently-extracted-historical","sha256":SHA256,"pages":673}]
    target.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    (PUBLIC/"historical-mfn-audit.json").write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(audit,ensure_ascii=False,indent=2))

if __name__=="__main__":
    main()
