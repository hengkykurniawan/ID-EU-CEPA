"""Reproduce the Annex 3-B index from the Council's 11 Nov 2026 PDF.
Usage: python scripts/extract_origin.py path/to/ST-11310-2026-ADD-6.pdf
Requires PyMuPDF 1.26.x. Source is pinned; changes need a new review.
"""
import hashlib
import json
import re
import sys
from pathlib import Path
import fitz

URL = "https://data.consilium.europa.eu/doc/document/ST-11310-2026-ADD-6/en/pdf"
SHA = "7a05075d33497eb00947aeebd12b0f90a06271f09661a84d8996a4d21d7d2216"
ROOT = Path(__file__).resolve().parents[1]
def clean(s):
    return re.sub(r"\s+", " ", s or "").strip()

def bounds(label):
    # The PDF mixes 4/6-digit endpoints, dotted notation and 2905.43-44.
    m = re.fullmatch(r"(\d[\d.]*)(?:\s*[-–]\s*(\d[\d.]*))?(?:\s+[-–]\s+(.+))?", label)
    if not m:
        return None
    a = m[1].replace(".", "")
    b = (m[2] or m[1]).replace(".", "")
    if len(b) == 2 and len(a) == 6:
        b = a[:4] + b
    assert len(a) in (4, 6) and len(b) in (4, 6), label
    lower, upper = a.ljust(6,"0"), b.ljust(6,"9")
    assert lower <= upper, label
    return lower, upper, m[3] or ""

def extract(path):
    raw = Path(path).read_bytes()
    assert hashlib.sha256(raw).hexdigest() == SHA, "Annex revision differs: review before use"
    pdf = fitz.open(stream=raw, filetype="pdf")
    assert len(pdf) == 146
    groups, sections, chapters = [], {}, {}
    section = chapter = current = None
    nrows = 0
    for p in range(18, 87):
        tables = pdf[p].find_tables().tables
        assert len(tables) == 1 and tables[0].col_count == 3, p+1
        for row in tables[0].extract():
            a,b,c = map(clean,row)
            if a.startswith(("Harmonized","PRODUCT-SPECIFIC")):
                continue
            nrows += 1
            if a.startswith("SECTION"):
                section = a
                sections[a] = {"title":b,"page":p+1}
                continue
            if a.startswith("Chapter"):
                chapter = a.split()[-1].zfill(2)
                chapters[chapter] = {"title":b,"note":c,"section":section,"page":p+1}
                current = None
                continue
            if not a:
                assert b.startswith("Section note:"), (p+1,row)
                sections[section]["title"] += " " + b
                continue
            corrections = {"315.81-7326.90":"7315.81-7326.90", "8518.21-8418.29":"8518.21-8518.29"}
            source_issue = a in corrections
            parsed = bounds(corrections.get(a,a))
            if parsed:
                lo, hi, qualifier = parsed
                current = {"id":len(groups)+1,"label":a,"start":lo,"end":hi,"chapter":chapter,"page":p+1,"rules":[]}
                if source_issue:
                    current["warning"] = f"Printed range {a} is malformed; {corrections[a]} is a contextual candidate only. Verify against the authoritative corrigendum."
                groups.append(current)
                if b:
                    current["rules"].append({"scope":qualifier,"rule":b,"comment":c,"page":p+1})
                continue
            assert current is not None, (p+1,row)
            # Some descriptions are subrows without HS codes. Keep all variants
            # and their hierarchy; never guess which variant a product satisfies.
            if not b:
                assert a == "- Others:" and p+1 == 61, (p+1,row)
                current["branch"] = a
                continue
            current["rules"].append({"scope":a,"rule":b,"comment":c,"page":p+1,
                                     **({"parentScope":current["branch"]} if "branch" in current else {})})
    assert nrows == 643, nrows
    assert len(chapters) == 96, len(chapters)
    assert all(g["rules"] for g in groups)
    # Exact first/last case and source-specific exceptions ensure full page range.
    assert groups[0]["label"] == "01.01-01.06" and groups[-1]["label"] == "97.01-97.06"
    assert len(pdf[88].find_tables().tables) == 1
    cumulation = [
        {"codes":["848210","848220","848280","848291","854370"],"countries":"Japan"},
        {"codes":"841320 841330 841350 841360 841480 845229 846711 846729 846789 848110 848120 848130 848140 848180 850131 850140 850421 850422 850423 850431 850434 851671 853610 853620 853641 853649 853661 853669 853670 853690".split(),"countries":"ASEAN Member States"},
        {"codes":["9028"],"countries":"Singapore, Vietnam"}
    ]
    # Validate manually indexed appendix codes against the official table.
    for entry in cumulation:
        for code in entry["codes"]:
            assert (code[:4]+" "+code[4:]).strip() in clean(pdf[89].get_text()),code
    return {"schemaVersion":1,"classification":"HS2022","source":URL,"sha256":SHA,
            "documentDate":"2026-11-11","tablePages":[19,87],"tableRows":nrows,
            "groups":groups,"chapters":chapters,"sections":sections,
            "quota":{"code":"160510","tonnes":376,"page":89,"rule":"CTH"},
            "cumulation":cumulation,"cumulationPage":90}

if __name__ == "__main__":
    data = extract(sys.argv[1])
    target = ROOT / "public/data/origin.json"
    target.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print(f'{len(data["groups"])} groups, {sum(len(g["rules"]) for g in data["groups"])} rule variants, {len(data["chapters"])} chapters')
