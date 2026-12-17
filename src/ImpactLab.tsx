import {useState} from 'react';
import {importScenario,dutyAmount} from './impact-scenarios.mjs';
import {compare} from './economics.mjs';
import type {TariffLine,Baseline} from './types';
export function ImpactLab({row,baseline,year,id}:{row:TariffLine|null;baseline:Baseline;year:number;id:boolean}){
 const [value,setValue]=useState(100000),[elasticity,setElasticity]=useState(1.5),[use,setUse]=useState(80);
 const [quantity,setQuantity]=useState(100),[specific,setSpecific]=useState(0),[rate,setRate]=useState(0),[unitSize,setUnitSize]=useState(100),[kind,setKind]=useState('compound');
 const c=row?compare(row,baseline,year):null;
 const result=c&&c.before!==null&&c.after!==null?importScenario({value,before:c.before,after:c.after,elasticity,utilisation:use/100}):null;
 const duty=dutyAmount({kind,value,rate,quantity,specific,unitSize});
 const money=(n:number)=>new Intl.NumberFormat(id?'id-ID':'en-GB',{style:'currency',currency:'EUR'}).format(n);
 const field=(label:string,v:number,set:(n:number)=>void,max?:number)=><label>{label}<input type="number" min="0" max={max} step="any" value={v} onChange={e=>{const n=Number(e.target.value);if(Number.isFinite(n))set(Math.min(max??Number.MAX_SAFE_INTEGER,Math.max(0,n)));}}/></label>;
 return <section className="panel"><h2>{id?'Laboratorium skenario ekonomi':'Economic scenario laboratory'}</h2>
 <p className="note">{id?'Simulasi permintaan satu pasar, bukan SMART, prediksi atau estimasi kausal. Tarif dasar perjanjian bukan tarif aktual.':'Single-market demand simulation, not SMART, a forecast or causal estimate. Agreement base rates are not actual applied tariffs.'}</p>
 <p>{row?row.code+' · '+row.description:(id?'Pilih produk terlebih dahulu.':'Select a product first.')}</p>
 <div className="inline-form">{field(id?'Nilai impor awal EUR':'Baseline import value EUR',value,setValue)}{field(id?'Elastisitas permintaan':'Demand elasticity',elasticity,setElasticity,20)}{field(id?'Pemanfaatan (%)':'Utilisation (%)',use,setUse,100)}</div>
 {result&&Object.values(result).every(Number.isFinite)?<div className="detail-grid">{[[id?'Impor simulasi':'Simulated imports',result.simulated],[id?'Perubahan impor':'Import change',result.change],[id?'Perubahan penerimaan tarif':'Tariff revenue change',result.revenueChange],[id?'Penghematan statis':'Static duty savings',result.staticSavings]].map(([label,n])=><div key={String(label)}><small>{label}</small><strong>{money(Number(n))}</strong></div>)}</div>:<p>{id?'Tarif yang dapat dibandingkan belum tersedia.':'Comparable rates unavailable, or scenario exceeds numeric range.'}</p>}
 <h3>{id?'Kalkulator bea bersyarat manual':'Manual special-duty calculator'}</h3><p className="note">{id?'Masukkan formula dan satuan yang telah diperiksa secara hukum. Ini bukan keputusan tarif otomatis.':'Enter a legally checked formula and consistent units. This is not an automatic tariff determination.'}</p>
 <div className="inline-form"><label>Formula<select value={kind} onChange={e=>setKind(e.target.value)}>{['ad-valorem','specific','compound','minimum','maximum'].map(k=><option key={k}>{k}</option>)}</select></label>{field('Ad valorem (%)',rate,setRate)}{field(id?'Kuantitas':'Quantity',quantity,setQuantity)}{field(id?'Bea spesifik EUR':'Specific duty EUR',specific,setSpecific)}{field(id?'Ukuran satuan':'Unit size',unitSize,setUnitSize)}</div>
 <strong>{duty===null||!Number.isFinite(duty)?'—':money(duty)}</strong></section>;
}
