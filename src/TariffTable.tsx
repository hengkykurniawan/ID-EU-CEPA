import {useEffect,useState} from 'react';
import type {TariffLine,Baseline} from './types';
import {compare,baselineObservation} from './economics.mjs';
import {exportData} from './exports';
export const fmt=(n:number|null|undefined,d=2)=>n==null?'—':n.toLocaleString('en-GB',{maximumFractionDigits:d});
export default function TariffTable({rows,baseline,year,t,onSelect}:{rows:TariffLine[];baseline:Baseline;year:number;t:(k:string)=>string;onSelect:(r:TariffLine)=>void}) {
  const [page,setPage]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>setPage(0),[rows]);
  const pages=Math.max(1,Math.ceil(rows.length/30));
  const currentPage=Math.min(page,pages-1);
  const firstPage=Math.max(0,Math.min(currentPage-2,pages-5));
  const pageNumbers=Array.from({length:Math.min(5,pages)},(_,i)=>firstPage+i);
  const pageButton=(number:number)=><button key={number} aria-label={`${t('goToPage')} ${number+1}`} aria-current={currentPage===number?'page':undefined} title={number===0?t('firstPage'):number===pages-1?t('lastPage'):undefined} onClick={()=>setPage(number)}>{number+1}</button>;
  const exp=async(format:'csv'|'xlsx')=>{setBusy(true);setError('');try{await exportData(rows,baseline,year,format);}catch(e){setError(String(e));}finally{setBusy(false);}};
  return <section className="table-section"><div className="section-heading"><h2>{t('total')}</h2><div className="actions"><span>{rows.length.toLocaleString()} {t('rows')}</span><button disabled={busy||!rows.length} onClick={()=>exp('csv')}>CSV ↓</button><button disabled={busy||!rows.length} onClick={()=>exp('xlsx')}>Excel ↓</button></div></div>{error&&<p role="alert">{error}</p>}
    <div className="table-scroll"><table><caption className="sr-only">{t('export')} · {baseline} · {year}</caption><thead><tr>{['product','description','raw','stage','before','after','delta','status'].map(k=><th key={k} scope="col">{t(k)}</th>)}</tr></thead><tbody>
    {rows.slice(currentPage*30,currentPage*30+30).map(r=>{const c=compare(r,baseline,year);return <tr key={r.id}><td><button className="text-button mono" onClick={()=>onSelect(r)}>{r.code}</button><small>{r.classification}</small></td><td className="description">{r.description}<small>{r.hierarchy}</small></td><td>{r.rawDuty||'—'}</td><td className="mono">{r.stage}</td><td>{fmt(c.before)}{baseline!=='base'&&baselineObservation(r,baseline)&&<small><a href={baselineObservation(r,baseline).source} target="_blank" rel="noreferrer">{baselineObservation(r,baseline).date} ↗</a></small>}</td><td>{fmt(c.after)}</td><td className={c.change}>{fmt(c.delta)}</td><td><span className={'change '+c.change}>{t(c.change)}</span><a href={`${r.source}#page=${r.page}`} target="_blank" rel="noreferrer">PDF {r.page} ↗</a></td></tr>;})}
    {!rows.length&&<tr><td colSpan={8}><div className="empty"><strong>{t('empty')}</strong><p>{t('emptyBody')}</p></div></td></tr>}
    </tbody></table></div><div className="pagination"><span className="page-count" aria-live="polite">{t('page')} {currentPage+1} / {pages}</span><nav className="page-controls" aria-label={t('pagination')}>
      <button disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>{t('prev')}</button>
      {firstPage>0&&<>{pageButton(0)}{firstPage>1&&<span className="page-ellipsis" aria-hidden="true">…</span>}</>}
      {pageNumbers.map(pageButton)}
      {pageNumbers[pageNumbers.length-1]<pages-1&&<>{pageNumbers[pageNumbers.length-1]<pages-2&&<span className="page-ellipsis" aria-hidden="true">…</span>}{pageButton(pages-1)}</>}
      <button disabled={currentPage+1>=pages} onClick={()=>setPage(currentPage+1)}>{t('next')}</button>
    </nav></div>
  </section>;
}
