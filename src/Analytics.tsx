import {useMemo,useState} from 'react';
import Chart from './Chart';
import {compare,summary,scheduledRate,weighted,availableBaselines,baselineObservation} from './economics.mjs';
import type {TariffLine,TradeRow,Baseline,Dataset} from './types';
import {fmt} from './TariffTable';
import {Research} from './Research';
import {ImpactLab} from './ImpactLab';
import {validationStatus} from './validation-status.mjs';
type Props={rows:TariffLine[];baseline:Baseline;year:number;dark:boolean;t:(s:string)=>string;id:boolean};
export function Empty({t}:{t:(s:string)=>string}) {return <div className="empty"><div className="empty-symbol" aria-hidden="true">▥</div><strong>{t('empty')}</strong><p>{t('emptyBody')}</p></div>;}
export function Metrics(p:Props&{trades:TradeRow[]}) {
  const s=summary(p.rows,p.baseline,p.year),w=weighted(p.rows,p.trades,p.baseline,p.year);
  return <div className="metrics">{[
    [p.t('total'),p.rows.length?fmt(s.total,0):'—',p.t('lineNote')],
    [p.t('average'),s.averageAfter==null?'—':fmt(s.averageAfter)+'%',p.t('before')+' '+fmt(s.averageBefore)+' · '+p.t('paired')],
    [p.t('savings'),w.savings==null?'—':'€'+fmt(w.savings,0),p.t('tradeYear')+' · '+p.t('missing')],
    [p.t('coverage'),s.coverage==null?'—':fmt(s.coverage,1)+'%',`${fmt(s.comparable,0)} / ${fmt(s.total,0)}`]
  ].map(([label,value,note])=><div className="metric" key={label}><h3>{label}</h3><b>{value}</b><small>{note}</small></div>)}</div>;
}
export function Evolution(p:Props) {
  const option=useMemo(()=>({tooltip:{trigger:'axis' as const},legend:{bottom:0},grid:{left:55,right:20,top:25,bottom:55},xAxis:{type:'category' as const,data:Array.from({length:16},(_,i)=>'Y'+i)},yAxis:{type:'value' as const,name:'%',min:0},series:[{name:p.t('after'),type:'line' as const,smooth:false,connectNulls:false,data:Array.from({length:16},(_,i)=>summary(p.rows,p.baseline,i).averageAfter),itemStyle:{color:'#08765b'},areaStyle:{opacity:0.06}}]}),[p.rows,p.baseline,p.t]);
  return <section className="panel"><h2>{p.t('tariffEvolution')}</h2>{p.rows.length?<><Chart option={option} label={p.t('tariffEvolution')} dark={p.dark}/><p className="note">{p.t('paired')}</p></>:<Empty t={p.t}/>}</section>;
}
export function Distribution(p:Props) {
  const s=summary(p.rows,p.baseline,p.year);
  const colors=['#08765b','#b45044','#8b9eae','#c9ced3'];
  return <section className="panel"><h2>{p.t('distribution')}</h2><div className="distribution">{Object.entries(s.counts).map(([k,v],i)=><div key={k}><div className="bar-label"><span><i style={{background:colors[i]}}/>{p.t(k)}</span><strong>{fmt(v,0)} <small>({s.total?fmt(v/s.total*100,1):'—'}%)</small></strong></div><div className="bar-track"><div style={{width:`${s.total?v/s.total*100:0}%`,background:colors[i]}}/></div></div>)}</div><div className="stat-pair"><span>{p.t('dutyFree')} <b>{fmt(s.dutyFree,0)}</b></span><span>{p.t('excluded')} <b>{fmt(s.exclusions,0)}</b></span></div></section>;
}
export function Coverage({dataset,t}:{dataset:Dataset;t:(s:string)=>string}) {
  const id=t('before').startsWith('Sebelum'),s=validationStatus(dataset),rates=dataset.checks?.simpleRatesAndStages||[];
  const checked=rates.reduce((n,r)=>n+r.independentlyCompared,0),eligible=rates.reduce((n,r)=>n+r.eligibleSimpleRows,0);
  const years=[...new Set(dataset.trade.filter(r=>/^\d{8}$/.test(r.code)).map(r=>r.year))].sort();
  return <section className="panel"><h2>{t('dataCoverage')}</h2><div className="table-scroll"><table><thead><tr>{(id?['Pemeriksaan / data','Status','Cakupan dan batasan']:['Check / input','Status','Coverage and limits']).map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
  <tr><td>{id?'Inventaris kode/halaman PDF':'PDF code/page inventory'}</td><td>{s.inventoryPassed?(id?'Lolos':'Passed'):(id?'Belum diverifikasi':'Pending')}</td><td>{s.total.toLocaleString()} {id?'pos tarif; bukan sertifikasi hukum':'tariff lines; not legal certification'}</td></tr>
  <tr><td>{id?'Tarif dasar sederhana dan kategori tahapan':'Simple base rates and staging categories'}</td><td>{checked>0&&checked===eligible&&rates.every(r=>!r.mismatches.length)?(id?'Lolos':'Passed'):(id?'Belum lengkap':'Incomplete')}</td><td>{checked.toLocaleString()} / {eligible.toLocaleString()} · {id?'Tarif spesifik, campuran dan bersyarat tetap terpisah':'Specific, compound and conditional duties remain separate'}</td></tr>
  {(['EU','ID'] as const).map(j=><tr key={j}><td>{j==='EU'?'CN2023':'BTKI2022'}</td><td>{id?'Rekonsiliasi nomenklatur belum selesai':'External nomenclature reconciliation pending'}</td><td>{dataset.coverage[j].observed.toLocaleString()} {t('rows')}</td></tr>)}
  <tr><td>MFN</td><td>{s.mfn?t('review'):t('missing')}</td><td>{s.mfn.toLocaleString()} / {s.total.toLocaleString()} · {id?'memerlukan tanggal dan klasifikasi yang cocok':'requires dated rates and matching classifications'}</td></tr>
  <tr><td>{id?'GSP historis UE':'Historical EU GSP'}</td><td>{s.gsp?t('review'):t('missing')}</td><td>{s.gsp.toLocaleString()} / {s.eu.toLocaleString()} · {id?'tidak diisi dengan tarif dasar perjanjian':'agreement base rates are not substituted'}</td></tr>
  <tr><td>COMEXT CN8</td><td>{s.tradeLines?(id?'Sebagian tersedia':'Partially available'):t('missing')}</td><td>{s.tradeLines.toLocaleString()} {id?'observasi':'observations'}{years.length?' · '+years.join(', '):''} · {id?'hanya cocokkan kode dan versi klasifikasi yang sama':'join only identical codes and classification versions'}</td></tr>
  <tr><td>BPS / {id?'aturan asal produk':'product origin rules'}</td><td>{id?'Belum lengkap':'Incomplete'}</td><td>{id?'Belum ada pencocokan otomatis yang tervalidasi':'No validated automatic joins'}</td></tr>
  </tbody></table></div><p className="note">{id?'Data yang hilang berbeda dengan tarif nol. Pemeriksaan ekstraksi tidak menetapkan hak preferensi CEPA.':'Missing data differ from zero tariffs. Extraction checks do not establish CEPA preference eligibility.'}</p><a href="data/quality.json" target="_blank" rel="noreferrer">{id?'Laporan pemeriksaan terstruktur':'Machine-readable quality report'} ↗</a></section>;
}
export function Sectors(p:Props) {
  const sectors=useMemo(()=>{
    const map=new Map<string,TariffLine[]>();p.rows.forEach(r=>{const k=r.code.slice(0,2);map.set(k,[...(map.get(k)||[]),r]);});
    return [...map].map(([code,rows])=>({code,s:summary(rows,p.baseline,p.year)})).sort((a,b)=>(b.s.averageBefore??0)-(b.s.averageAfter??0)-((a.s.averageBefore??0)-(a.s.averageAfter??0)));
  },[p.rows,p.baseline,p.year]);
  return <section className="panel"><h2>{p.id?'Perubahan tarif per HS2':'Tariff changes by HS2 sector'}</h2><p className="note">{p.t('paired')}</p>{sectors.length?<><Chart dark={p.dark} label={p.id?'Penurunan tarif sektoral':'Sector tariff reductions'} option={{tooltip:{trigger:'axis'},grid:{left:50,right:20,top:20,bottom:45},xAxis:{type:'category',data:sectors.slice(0,16).map(s=>s.code)},yAxis:{type:'value',name:'pp'},series:[{type:'bar',data:sectors.slice(0,16).map(s=>s.s.averageBefore==null?null:s.s.averageBefore-s.s.averageAfter!),itemStyle:{color:'#08765b'}}]}}/><div className="table-scroll"><table><thead><tr>{['HS2',p.t('total'),p.t('before'),p.t('after'),p.t('coverage')].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{sectors.map(({code,s})=><tr key={code}><td>{code}</td><td>{s.total}</td><td>{fmt(s.averageBefore)}</td><td>{fmt(s.averageAfter)}</td><td>{fmt(s.coverage)}%</td></tr>)}</tbody></table></div></>:<Empty t={p.t}/>}</section>;
}
export function Commodity(p:Props&{selected:TariffLine|null;onSelect:(r:TariffLine)=>void}) {
  const r=p.selected, [other,setOther]=useState('');const [value,setValue]=useState(100000),[use,setUse]=useState(100);
  const c=r?compare(r,p.baseline,p.year):null;const r2=p.rows.find(x=>x.id===other);
  return <section className="panel"><h2>{p.t('product')}</h2><label>{p.t('select')}<select value={r?.id||''} onChange={e=>{const v=p.rows.find(x=>x.id===e.target.value);if(v)p.onSelect(v);}}><option value="">{p.t('select')}</option>{p.rows.map(x=><option key={x.id} value={x.id}>{x.code} · {x.description.slice(0,150)}</option>)}</select></label>
  {r&&c?<><h3 className="product-heading"><span className="mono">{r.code}</span> {r.description}</h3><p className="note">{r.hierarchy}</p><div className="detail-grid"><div><small>{p.t('raw')}</small><strong>{r.rawDuty||'—'}</strong></div><div><small>{p.t('stage')}</small><strong>{r.stage}</strong></div><div><small>{p.t('before')}</small><strong>{fmt(c.before)}</strong></div><div><small>{p.t('after')}</small><strong>{fmt(c.after)}</strong></div></div>
  <div className="table-scroll"><table><thead><tr><th>{p.t('baseline')}</th><th>{p.t('before')}</th><th>{p.t('after')}</th><th>{p.t('delta')}</th></tr></thead><tbody>{(availableBaselines([r]) as Baseline[]).map(b=>{const x=compare(r,b,p.year);return <tr key={b}><td>{p.t(b)}<small>{b==='base'?'2023-01-01':baselineObservation(r,b)?.date||p.t('missing')}</small>{b!=='base'&&baselineObservation(r,b)&&<small><a href={baselineObservation(r,b).source} target="_blank" rel="noreferrer">{p.t('source')} ↗</a></small>}</td><td>{fmt(x.before)}</td><td>{fmt(x.after)}</td><td>{fmt(x.delta)}</td></tr>;})}</tbody></table></div>
  <div className="inline-form"><label>{p.t('value')}<input type="number" min="0" value={value} onChange={e=>setValue(Math.max(0,Number(e.target.value)||0))}/></label><label>{p.t('utilisation')}<input type="number" min="0" max="100" value={use} onChange={e=>setUse(Math.min(100,Math.max(0,Number(e.target.value)||0)))}/></label><div className="saving-output"><small>{p.t('savings')} · {p.id?'skenario pengguna':'user scenario'}</small><strong>{c.delta==null?'—':'€'+fmt(-c.delta/100*value*use/100)}</strong></div></div>
  <p>{r.notes}</p><p><a href={`${r.source}#page=${r.page}`} target="_blank" rel="noreferrer">{p.t('source')} · PDF {r.page} ↗</a> · {r.classification} · {p.t('review')}: {r.review}</p>
  <label>{p.t('comparison')}<select value={other} onChange={e=>setOther(e.target.value)}><option value="">{p.t('select')}</option>{p.rows.filter(x=>x.id!==r.id).map(x=><option key={x.id} value={x.id}>{x.code} · {x.description.slice(0,100)}</option>)}</select></label>
  <Chart dark={p.dark} label={p.t('comparison')} option={{tooltip:{trigger:'axis'},legend:{bottom:0},grid:{left:45,right:20,top:20,bottom:65},xAxis:{type:'category',data:Array.from({length:16},(_,i)=>'Y'+i)},yAxis:{type:'value',name:'%'},series:[r,...(r2?[r2]:[])].map((x,i)=>({name:x.code,type:'line',data:Array.from({length:16},(_,y)=>scheduledRate(x,y)),itemStyle:{color:i?'#d18b3b':'#08765b'}}))}}/>
  </>:<Empty t={p.t}/>}</section>;
}
export function Trade(p:Props&{trades:TradeRow[];history:TradeRow[];mode:'trade'|'weighted'}) {
  const w=weighted(p.rows,p.trades,p.baseline,p.year);
  const detailedYears=[...new Set(p.history.filter(r=>/^\d{8}$/.test(r.code)).map(r=>r.year))].sort();
  const totals=p.history.filter(r=>r.code==='TOTAL'&&r.currency==='EUR').sort((a,b)=>a.year-b.year);
  return <section className="panel"><h2>{p.mode==='weighted'?p.t('average'):p.id?'Observasi perdagangan':'Trade observations'}</h2>{p.trades.length?<><div className="detail-grid"><div><small>{p.id?'Nilai tercakup EUR':'Covered value EUR'}</small><strong>{fmt(w.covered,0)}</strong></div><div><small>{p.t('coverage')}</small><strong>{fmt(w.coverage)}%</strong></div><div><small>{p.t('before')}</small><strong>{fmt(w.before)}</strong></div><div><small>{p.t('after')}</small><strong>{fmt(w.after)}</strong></div></div><p>{p.id?'Produk diperdagangkan yang cocok':'Matched traded products'}: {w.productsTraded} · {p.t('savings')}: {w.savings==null?'—':'€'+fmt(w.savings,0)}</p><div className="table-scroll"><table><thead><tr>{['Year','Reporter','Code','Classification','Value','Currency','Source'].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{p.trades.slice(0,200).map((r,i)=><tr key={i}><td>{r.year}</td><td>{r.reporter}</td><td>{r.code}</td><td>{r.classification}</td><td>{fmt(r.value)}</td><td>{r.currency}</td><td><a href={r.source} target="_blank" rel="noreferrer">↗</a></td></tr>)}</tbody></table></div></>:<p className="empty">{p.t('tradeMissing')}</p>}
  <p className="note">{p.id?'Tahun dengan data 8 digit untuk pilihan ini: ':'Years with eight-digit observations for this selection: '}{detailedYears.join(', ')||(p.id?'belum tersedia':'none loaded')}. {p.id?'Tarif tertimbang dan penghematan hanya mencakup kode serta versi klasifikasi yang cocok.':'Weighted tariffs and savings cover only matched codes and classification versions.'}</p>
  {p.mode==='trade'&&totals.length>0&&<><h3>{p.id?'Perdagangan barang total 2015–2025':'Total goods trade 2015–2025'}</h3><Chart dark={p.dark} label={p.id?'Perdagangan barang dalam EUR':'Goods trade in EUR'} option={{tooltip:{trigger:'axis'},grid:{left:65,right:20,top:25,bottom:35},xAxis:{type:'category',data:totals.map(r=>r.year)},yAxis:{type:'value',name:'EUR bn',axisLabel:{formatter:(v:number)=>(v/1e9).toFixed(1)}},series:[{type:'line',data:totals.map(r=>r.value),itemStyle:{color:'#08765b'}}]}}/><p className="note">{p.id?'Agregat barang total digunakan untuk konteks, bukan untuk menghitung tarif tertimbang per produk.':'Total-goods aggregates provide context and are not used to calculate product-level weighted tariffs.'}</p></>}
  <p className="note">{p.id?'Eurostat mencatat impor CIF dan ekspor FOB. BPS dan Eurostat dapat berbeda akibat valuasi, negara mitra, waktu dan perdagangan melalui negara ketiga. Jangan menjumlahkan agregat UE dengan negara anggota.':'Eurostat records CIF imports and FOB exports. BPS and Eurostat can differ through valuation, partner attribution, timing and third-country routing. Do not add the EU aggregate to member states.'}</p></section>;
}
export function Impact(p:Props&{selected:TariffLine|null;onSelect:(r:TariffLine)=>void}) {return <><Commodity {...p}/><ImpactLab row={p.selected} baseline={p.baseline} year={p.year} id={p.id}/><Research id={p.id}/></>;}
