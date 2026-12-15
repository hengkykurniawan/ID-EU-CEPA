/** Constant world-price, full pass-through, single-market scenario. Not SMART or a causal estimate. Rates are percentage points. */
export function importScenario({value,before,after,elasticity,utilisation=1}){
 if(![value,before,after,elasticity,utilisation].every(Number.isFinite)||Math.min(value,before,after,elasticity,utilisation)<0||utilisation>1)throw Error('Invalid scenario');
 const eligible=value*utilisation;
 const changed=eligible*((1+after/100)/(1+before/100))**(-elasticity);
 const unchanged=value-eligible;
 return {baseline:value,simulated:changed+unchanged,change:changed-eligible,revenueChange:changed*after/100-eligible*before/100,staticSavings:eligible*(before-after)/100};
}
/** Explicitly selected, legally validated formula only; no automatic inference from raw duty strings. */
export function dutyAmount({kind,value,rate=0,quantity,specific,unitSize}){
 if(!Number.isFinite(value)||value<0||!Number.isFinite(rate)||rate<0)throw Error('Invalid value/rate');
 const ad=value*rate/100;
 if(kind==='ad-valorem')return ad;
 if(!['specific','compound','minimum','maximum'].includes(kind))return null;
 if(![quantity,specific,unitSize].every(Number.isFinite)||quantity<0||specific<0||unitSize<=0)return null;
 const fixed=quantity*specific/unitSize;
 return kind==='specific'?fixed:kind==='compound'?ad+fixed:kind==='minimum'?Math.min(ad,fixed):Math.max(ad,fixed);
}
