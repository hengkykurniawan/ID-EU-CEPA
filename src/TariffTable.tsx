import {useEffect,useState} from 'react';
import type {TariffLine,Baseline} from './types';
import {compare} from './economics.mjs';
import {exportData} from './exports';
export const fmt=(n:number|null|undefined,d=2)=>n==null?'—':n.toLocaleString('en-GB',{maximumFractionDigits:d});
export default function TariffTable({rows,baseline,year,t,onSelect}:{rows:TariffLine[];baseline:Baseline;year:number;t:(k:string)=>string;onSelect:(r:TariffLine)=>void}) {
  const [page,setPage]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>setPage(0),[rows]);
  const pages=Math.max(1,Math.ceil(rows.length/30));
  const exp=async(format:'csv'|'xlsx')=>{setBusy(true);setError('');try{await exportData(rows,baseline,year,format);}catch(e){setError(String(e));}finally{setBusy(false);}};
  return <section className="table-section"><div className="section-heading"><h2>{t('total')}</h2><div className="actions"><span>{rows.length.toLocaleString()} {t('rows')}</span><button disabled={busy||!rows.length} onClick={()=>exp('csv')}>CSV ↓</button><button disabled={busy||!rows.length} onClick={()=>exp('xlsx')}>Excel ↓</button></div></div>{error&&<p role="alert">{error}</p>}
    <div className="table-scroll"><table><caption className="sr-only">{t('export')} · {baseline} · {year}</caption><thead><tr>{['product','description','raw','stage','before','after','delta','status'].map(k=><th key={k} scope="col">{t(k)}</th>)}</tr></thead><tbody>
    {rows.slice(page*30,page*30+30).map(r=>{const c=compare(r,baseline,year);return <tr key={r.id}><td><button className="text-button mono" onClick={()=>onSelect(r)}>{r.code}</button><small>{r.classification}</small></td><td className="description">{r.description}<small>{r.hierarchy}</small></td><td>{r.rawDuty||'—'}</td><td className="mono">{r.stage}</td><td>{fmt(c.before)}</td><td>{fmt(c.after)}</td><td className={c.change}>{fmt(c.delta)}</td><td><span className={'change '+c.change}>{t(c.change)}</span><a href={`${r.source}#page=${r.page}`} target="_blank" rel="noreferrer">PDF {r.page} ↗</a></td></tr>;})}
    {!rows.length&&<tr><td colSpan={8}><div className="empty"><strong>{t('empty')}</strong><p>{t('emptyBody')}</p></div></td></tr>}
    </tbody></table></div><div className="pagination"><span>{t('page')} {page+1} / {pages}</span><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>{t('prev')}</button><button disabled={page+1>=pages} onClick={()=>setPage(p=>p+1)}>{t('next')}</button></div>
  </section>;
}
