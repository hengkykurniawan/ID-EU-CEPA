import {test} from 'node:test';
import assert from 'node:assert/strict';
import {importScenario,dutyAmount} from '../src/impact-scenarios.mjs';
test('no tariff change or no utilisation yields no impact',()=>{
 assert.equal(importScenario({value:100,before:10,after:10,elasticity:2}).change,0);
 assert.equal(importScenario({value:100,before:10,after:0,elasticity:2,utilisation:0}).change,0);
});
test('elasticity zero isolates static revenue effect',()=>assert.equal(importScenario({value:100,before:10,after:0,elasticity:0}).revenueChange,-10));
test('compound and alternative duties',()=>{
 const x={value:1000,rate:10,quantity:200,specific:25,unitSize:100};
 assert.equal(dutyAmount({...x,kind:'compound'}),150);
 assert.equal(dutyAmount({...x,kind:'minimum'}),50);
 assert.equal(dutyAmount({...x,kind:'maximum'}),100);
 assert.equal(dutyAmount({...x,kind:'TRQ'}),null);
 assert.equal(dutyAmount({...x,kind:'specific',quantity:undefined}),null);
});
