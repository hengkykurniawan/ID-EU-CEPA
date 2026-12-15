import fs from 'node:fs/promises';
const filename='public/data/observatory.json';
const data=JSON.parse(await fs.readFile(filename,'utf8'));
const observations=JSON.parse(await fs.readFile('data/baseline-observations-2026-12-15.json','utf8'));
for(const o of observations){
 const matches=data.rows.filter(r=>r.jurisdiction===o.jurisdiction&&r.classification===o.classification&&r.code===o.code);
 if(matches.length!==1)throw Error('Ambiguous or missing schedule match: '+o.code);
 const row=matches[0];
 for(const regime of ['mfn','gsp']){
  if(row[regime]&&row[regime].date>=o.date&&row[regime].status!=='secondary-source-observation')continue;
  row[regime]={value:o[regime],date:o.date,source:o.source,legalSources:o.legalSources,status:o.status,notes:o.notes};
 }
}
const note='Pilot MFN/GSP observations from secondary TARIC mirror, checked 15 Dec 2026; no independent official transaction certification. See each baseline source. Other missing observations remain null.';
if(!data.limitations.includes(note))data.limitations.push(note);
await fs.writeFile(filename,JSON.stringify(data));
console.log('Attached baseline pilot',observations.length,'lines');
