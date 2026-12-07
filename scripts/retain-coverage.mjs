/** Keep already acquired Indonesia schedule parts when an official host is transiently unavailable.
 * The seed is an immutable repository commit containing both complete ID PDF extractions.
 * Only entirely absent source parts are restored; freshly extracted rows always win.
 */
import fs from 'node:fs/promises';
const path='public/data/observatory.json';
const data=JSON.parse(await fs.readFile(path,'utf8'));
const commit='1d9ae22a7d8ef82f05d6e1fe9419c57e62653d73';
const parts=[4,5].filter(n=>!data.rows.some(r=>r.jurisdiction==='ID'&&r.source===`https://data.consilium.europa.eu/doc/document/ST-11310-2026-ADD-${n}/en/pdf`));
if(parts.length){
  const url=`https://raw.githubusercontent.com/hengkykurniawan/ID-EU-CEPA/${commit}/public/data/observatory.json`;
  const response=await fetch(url,{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error('Cannot recover previous official-source extraction: '+response.status);
  const seed=await response.json();
  for(const n of parts){
    const source=`https://data.consilium.europa.eu/doc/document/ST-11310-2026-ADD-${n}/en/pdf`;
    const oldSource=seed.sources.find(s=>s.id===`council-add-${n}`&&s.status==='downloaded');
    const rows=seed.rows.filter(r=>r.jurisdiction==='ID'&&r.source===source);
    if(!oldSource?.sha256||!rows.length)throw Error('Missing retained-source provenance: '+n);
    data.rows.push(...rows);
    const failed=data.sources.find(s=>s.id===oldSource.id);
    data.sources=data.sources.filter(s=>s.id!==oldSource.id);
    data.sources.push({...oldSource,title:oldSource.id,status:'retained previous extraction',retained_from_commit:commit,latest_acquisition_error:failed?.error||null});
    console.log('Retained official source part',n,rows.length,'rows; original PDF hash',oldSource.sha256);
  }
  delete data.checks; // A changed schedule must be audited again before publication.
  for(const c of Object.values(data.coverage))delete c.extractionVerified;
  data.rows.sort((a,b)=>a.jurisdiction.localeCompare(b.jurisdiction)||a.code.localeCompare(b.code));
  for(const j of ['EU','ID'])data.coverage[j].observed=data.rows.filter(r=>r.jurisdiction===j).length;
  data.limitations.push(`Unavailable Indonesia source parts ${parts.join(', ')} retained from previously successful extraction at immutable commit ${commit}; original retrieval dates and PDF hashes preserved.`);
  await fs.writeFile(path,JSON.stringify(data));
  const quality=JSON.parse(await fs.readFile('public/data/quality.json','utf8'));
  delete quality.checks;
  quality.coverage=data.coverage;quality.retainedFromCommit=commit;quality.retainedParts=parts;quality.limitations=data.limitations;
  quality.reviewRows=data.rows.filter(r=>r.review==='review').length;
  quality.nonAdValorem=data.rows.filter(r=>r.base===null).length;
  quality.stageCounts=Object.fromEntries([...new Set(data.rows.map(r=>r.stage))].map(s=>[s,data.rows.filter(r=>r.stage===s).length]));
  for(const n of parts)quality.sources.push({source:`council-add-${n}`,rows:data.rows.filter(r=>r.jurisdiction==='ID'&&r.source.endsWith(`ADD-${n}/en/pdf`)).length,retainedFromCommit:commit});
  await fs.writeFile('public/data/quality.json',JSON.stringify(quality,null,2));
  await fs.writeFile('DATA_QUALITY_REPORT.md',`# Data quality and coverage\n\n**Research preview: not independently certified.**\n\n| Jurisdiction | Available tariff rows | Official expected count | Independently verified |\n|---|---:|---|---|\n${Object.entries(data.coverage).map(([j,c])=>`| ${j} | ${c.observed} | ${c.expected??'Pending'} | No |`).join('\n')}\n\n${data.limitations.map(s=>'- '+s).join('\n')}\n\nSee public/data/quality.json and source-level retrieval dates and hashes in public/data/observatory.json.\n`);
}else console.log('Both Indonesia schedule parts present; no recovery required.');
