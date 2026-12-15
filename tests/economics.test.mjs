import {test} from 'node:test';
import assert from 'node:assert/strict';
import {scheduledRate,summary,compare,weighted,filterRows,csvExport,validateDataset,availableBaselines} from '../src/economics.mjs';
const line=(overrides={})=>({id:'EU:01012100',jurisdiction:'EU',code:'01012100',classification:'CN2023',description:'Test fixture only',base:12,rawDuty:'12',stage:'B3',mfn:null,gsp:null,review:'parsed',page:1,source:'https://example.org/fixture',...overrides});
test('four stages include initial year; final year zero',()=>{assert.deepEqual([0,1,2,3].map(y=>scheduledRate(line(),y)),[9,6,3,0]);});
test('legal flooring and final stages across categories',()=>{assert.equal(scheduledRate(line({base:7.7,stage:'B5'}),0),6.4);for(const [stage,end] of Object.entries({B3:3,B5:5,B7:7,C:10,D:15})){assert.equal(scheduledRate(line({stage}),end),0);assert.equal(scheduledRate(line({stage}),15),0);}});
test('special categories and conditional duties',()=>{assert.equal(scheduledRate(line({stage:'B5 50'}),4),6);assert.equal(scheduledRate(line({stage:'B5 50'}),5),0);assert.equal(scheduledRate(line({stage:'MOP 50'}),14),12);assert.equal(scheduledRate(line({stage:'MOP 50'}),15),6);for(const stage of ['X','TRQ-HS / B5','B3(EP)','unknown']) assert.equal(scheduledRate(line({stage}),5),null);});
test('zero, missing and complex duties stay distinct',()=>{assert.equal(compare(line({base:0,stage:'A'}),'base',0).change,'unchanged');assert.equal(compare(line({base:null,stage:'A'}),'base',0).change,'nonComparable');assert.equal(compare(line(),'gsp',0).before,null);assert.equal(scheduledRate(line({review:'review'}),3),null);});
test('denominator counts and paired means exclude missing',()=>{const s=summary([line(),line({base:0}),line({base:null}),line({stage:'X'})],'base',0);assert.equal(Object.values(s.counts).reduce((a,b)=>a+b),4);assert.equal(s.comparable,2);assert.equal(s.coverage,50);assert.equal(s.averageBefore,6);assert.equal(s.averageAfter,4.5);assert.equal(s.exclusions,1);assert.equal(summary([],'base',0).coverage,null);});
test('GSP increase does not imply CEPA exceeds MFN',()=>{assert.equal(compare(line({gsp:{value:0}}),'gsp',0).change,'increase');});
test('weighted rates require exact classification and same denominator',()=>{const t=(v,c='CN2023')=>({code:'01012100',classification:c,currency:'EUR',value:v});const w=weighted([line()],[t(100),t(100,'CN2024'),t(null)],'base',0);assert.equal(w.coverage,50);assert.equal(w.before,12);assert.equal(w.after,9);assert.equal(w.savings,3);assert.equal(weighted([line()],[],'base',0).savings,null);});
test('filters preserve direction and prefixes',()=>{assert.equal(filterRows([line(),line({jurisdiction:'ID'})],{direction:'ID-EU',prefix:'0101'}).length,1);assert.equal(filterRows([line()],{query:'fixture'}).length,1);});
test('CSV preserves leading codes, provenance, quotes and formula protection',()=>{const text=csvExport([line({description:'=1+1,"test"'})],'base',0);assert.match(text,/"01012100"/);assert.match(text,/"'=1\+1,""test"""/);assert.match(text,/2023-01-01/);});
test('invalid years rejected',()=>{for(const y of [-1,16,0.5,NaN])assert.throws(()=>scheduledRate(line(),y));});
test('aggregate TOTAL and HS observations do not inflate detailed trade denominators',()=>{
 const trades=[{code:'01012100',classification:'CN2023',currency:'EUR',value:100},{code:'TOTAL',classification:'AGGREGATE',currency:'EUR',value:100},{code:'01',classification:'AGGREGATE',currency:'EUR',value:100}];
 const w=weighted([line()],trades,'base',0);assert.equal(w.observed,100);assert.equal(w.coverage,100);assert.equal(w.savings,3);
 assert.equal(weighted([line()],trades.slice(1),'base',0).coverage,null);
});
test('full elimination can be known for a specific duty without an AVE',()=>{assert.equal(scheduledRate(line({base:null,stage:'B5'}),4),null);assert.equal(scheduledRate(line({base:null,stage:'B5'}),5),0);assert.equal(compare(line({base:null,stage:'B5'}),'base',5).change,'nonComparable');});
test('zero-value trade observations are not counted as products actually traded',()=>{
 const trades=[{code:'01012100',classification:'CN2023',currency:'EUR',value:0}];
 const w=weighted([line()],trades,'base',0);assert.equal(w.productsTraded,0);assert.equal(w.observed,0);assert.equal(w.savings,null);
 assert.equal(weighted([line()],[{...trades[0],value:1}],'base',0).productsTraded,1);
});
test('schema rejects duplicates and negative rates',()=>{const d={schemaVersion:1,rows:[line()],trade:[],sources:[],coverage:{}};assert.equal(validateDataset(d),d);assert.throws(()=>validateDataset({...d,rows:[line(),line()]}));assert.throws(()=>validateDataset({...d,rows:[line({base:-1})]}));});

test('applied and MFN options remain visible even if data is missing',()=>{
 assert.deepEqual(availableBaselines([line()]),['applied','base','mfn','gsp']);
 assert.deepEqual(availableBaselines([line({jurisdiction:'ID'})]),['applied','base','mfn']);
});
test('applied 2026 baseline uses GSP if known, MFN when GSP suspended, never agreement base',()=>{
 const mfn={value:7.5,date:'2026-12-15'},gsp={value:2.6,date:'2026-12-15'};
 assert.equal(compare(line({code:'09012100',mfn,gsp}),'applied',0).before,2.6);
 assert.equal(compare(line({code:'15111000',mfn,gsp}),'applied',0).before,7.5);
 assert.equal(compare(line({code:'09012100',mfn}),'applied',0).before,null);
 assert.equal(compare(line({code:'09012100',gsp:{...gsp,date:'2023-01-01'}}),'applied',0).before,null);
 assert.equal(compare(line({jurisdiction:'ID',mfn}),'applied',0).before,7.5);
});

test('historical statutory MFN stays distinct from 2026 and agreement base',()=>{const r=line({jurisdiction:'ID',mfn2023:{value:5,date:'2023-01-01',source:'https://example.org/pmk'}});assert.equal(compare(r,'mfn2023',0).before,5);assert.equal(compare(r,'applied',0).before,null);assert.equal(compare(r,'base',0).before,12);assert.ok(availableBaselines([r]).includes('mfn2023'));});
