import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeHS,lookupOrigin,mappingStatus,parseSimpleRule,calculateOrigin} from '../src/origin.mjs';
const d=JSON.parse(fs.readFileSync('public/data/origin.json','utf8'));
const rows=JSON.parse(fs.readFileSync('public/data/observatory.json','utf8')).rows;
test('official Annex 3-B inventory and tariff-line coverage',()=>{
 assert.equal(d.sha256,'7a05075d33497eb00947aeebd12b0f90a06271f09661a84d8996a4d21d7d2216');
 assert.equal(d.groups.length,460);
 assert.equal(d.groups.flatMap(g=>g.rules).length,495);
 assert.equal(d.tableRows,643);assert.equal(Object.keys(d.chapters).length,96);
 const counts={};
 for(const r of rows){const status=mappingStatus(d,r.code);const k=r.jurisdiction+':'+status;counts[k]=(counts[k]??0)+1;}
 assert.equal(counts['EU:missing'],32);assert.equal(counts['ID:missing'],24);
 assert.equal(counts['EU:ambiguous'],5);assert.equal(counts['ID:ambiguous'],6);
 assert.equal(counts['EU:source-warning'],92);assert.equal(counts['ID:source-warning'],105);
 assert.equal((counts['EU:mapped']??0)+(counts['EU:variant']??0),9626);
 assert.equal((counts['ID:mapped']??0)+(counts['ID:variant']??0),11284);
});
test('lookup respects nested descriptions, exact bounds and source warnings',()=>{
 assert.equal(normalizeHS('0901.21.00'),'09012100');assert.equal(normalizeHS('090x'),null);
 assert.ok(lookupOrigin(d,'09012100').length);
 assert.ok(lookupOrigin(d,'09').length>1);
 assert.equal(mappingStatus(d,'25010000'),'ambiguous');
 assert.equal(mappingStatus(d,'73158100'),'source-warning');
 assert.equal(mappingStatus(d,'88071000'),'missing');
 assert.equal(mappingStatus(d,'61091000'),'variant');
 assert.equal(d.quota.tonnes,376);
 assert.ok(d.cumulation.some(c=>c.countries==='Japan'&&c.codes.includes('848210')));
});
test('simple calculator handles or, and, thresholds, missing and malformed inputs',()=>{
 const p=parseSimpleRule('CTH; or MaxNOM 50 % (EXW).');
 assert.ok(p); assert.equal(calculateOrigin(p,'64039900','640399','100','50').pass,true);
 assert.equal(calculateOrigin(p,'64039900','640399','100','51').pass,false);
 assert.equal(calculateOrigin(p,'64039900','640399','','').pass,null);
 assert.equal(calculateOrigin(p,'64039900','640399','0','0').pass,null);
 assert.equal(calculateOrigin(parseSimpleRule('CTH and MaxNOM 50 % (EXW).'),'64039900','640399','100','50').pass,false);
 assert.equal(calculateOrigin(parseSimpleRule('CC'),'64039900','650000','','').pass,true);
 assert.equal(calculateOrigin(parseSimpleRule('CC'),'64039900','war','','').pass,null);
 assert.equal(parseSimpleRule('CTH except from heading 64.06; or MaxNOM 50 % (EXW).'),null);
 assert.equal(parseSimpleRule('CTH, provided that sugar is at most 40 %'),null);
});
