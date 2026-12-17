// Usage: node scripts/reconcile-nomenclature.mjs EU|ID official-inventory.json
// Inventory: {classification,source, codes:[string,...]}; use independently sourced leaf codes.
import fs from 'node:fs/promises';
const [jurisdiction,path]=process.argv.slice(2);
if(!['EU','ID'].includes(jurisdiction)||!path)throw Error('Provide jurisdiction and official inventory path');
const inventory=JSON.parse(await fs.readFile(path,'utf8'));
const classification=jurisdiction==='EU'?'CN2023':'BTKI2022';
if(inventory.classification!==classification||!/^https:\/\//.test(inventory.source)||!Array.isArray(inventory.codes)||!inventory.codes.length||inventory.codes.some(c=>typeof c!=='string'||!/^\d{8}$/.test(c)))throw Error('Invalid independent inventory');
const data=JSON.parse(await fs.readFile('public/data/observatory.json','utf8'));
const rows=data.rows.filter(r=>r.jurisdiction===jurisdiction);
const codes=new Set(rows.map(r=>r.code)), official=new Set(inventory.codes);
const missing=[...official].filter(c=>!codes.has(c)), extra=[...codes].filter(c=>!official.has(c));
const report={jurisdiction,classification,source:inventory.source,official:official.size,observed:codes.size,duplicateInventory:inventory.codes.length-official.size,repeatedScheduleCodes:rows.length-codes.size,missing,extra,exactCodeMatch:!missing.length&&!extra.length&&inventory.codes.length===official.size,legalCertification:false};
console.log(JSON.stringify(report,null,2));
if(!report.exactCodeMatch)process.exitCode=1;
