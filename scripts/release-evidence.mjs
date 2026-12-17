import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const raw=await fs.readFile('dist/data/observatory.json');
const data=JSON.parse(raw);
const sha=createHash('sha256').update(raw).digest('hex');
const counts={};
for(const jurisdiction of ['EU','ID']){
 const rows=data.rows.filter(r=>r.jurisdiction===jurisdiction);
 counts[jurisdiction]={lines:rows.length,mfn2023:rows.filter(r=>Number.isFinite(r.mfn2023?.value)).length,mfn:rows.filter(r=>Number.isFinite(r.mfn?.value)).length,gsp:jurisdiction==='EU'?rows.filter(r=>Number.isFinite(r.gsp?.value)).length:null};
}
const originRaw=await fs.readFile('dist/data/origin.json');
const origin=JSON.parse(originRaw);
const originChecksum=createHash('sha256').update(originRaw).digest('hex');
const version={originChecksum,originSourceSha256:origin.sha256,originRuleGroups:origin.groups.length,commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),buildTime:new Date().toISOString(),datasetChecksum:sha,coverage:counts};
await fs.writeFile('dist/version.json',JSON.stringify(version,null,2)+'\n');
console.log(version);
