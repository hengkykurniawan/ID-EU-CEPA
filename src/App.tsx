import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {dictionary,members,modules,sources} from './catalog';
import {filterRows,validateDataset,compare,summary,availableBaselines} from './economics.mjs';
import type {Dataset,TariffLine,Baseline,Source} from './types';
import TariffTable from './TariffTable';
import {Metrics,Evolution,Distribution,Coverage,Sectors,Commodity,Trade,Impact} from './Analytics';
import {Methodology,Regulation,NonTariff} from './Research';
import {downloadBlob} from './exports';
import DataNotice from './DataNotice';
import OriginExplorer from './OriginExplorer';
import PreferenceExplorer from './PreferenceExplorer';

const empty:Dataset={schemaVersion:1,generatedAt:null,status:'not-loaded',rows:[],trade:[],sources,coverage:{EU:{expected:null,observed:0,verified:false},ID:{expected:null,observed:0,verified:false}},limitations:[]};
const stored=(key:string,fallback:string)=>{try{return localStorage.getItem(key)||fallback;}catch{return fallback;}};
export default function App() {
  const [dataset,setDataset]=useState<Dataset>(empty),[loadError,setLoadError]=useState(''),[loading,setLoading]=useState(true);
  const sourceRequest=useRef<AbortController|null>(null);
  const headerRef=useRef<HTMLElement|null>(null);
  const [lang,setLang]=useState(stored('cepa-lang','en')),[dark,setDark]=useState(stored('cepa-theme','light')==='dark');
  const [module,setModule]=useState(location.hash.slice(1)||'dashboard'),[nav,setNav]=useState(false);
  const [direction,setDirection]=useState('ID-EU'),[member,setMember]=useState('EU27_2020'),[baseline,setBaseline]=useState<Baseline>('applied'),[year,setYear]=useState(0);
  const [tradeYear,setTradeYear]=useState(2023),[query,setQuery]=useState(''),[level,setLevel]=useState(2),[prefix,setPrefix]=useState(''),[change,setChange]=useState('all');
  const [selectedId,setSelectedId]=useState(''),[preferenceCode,setPreferenceCode]=useState('');
  const id=lang==='id';
  const currentYear=new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Europe/Amsterdam'}).format(new Date());
  const t=useCallback((key:string)=>dictionary[key]?.[id?1:0]||key,[id]);
  useEffect(()=>{const header=headerRef.current;if(!header)return;const update=()=>document.documentElement.style.setProperty('--header-height',`${header.getBoundingClientRect().height}px`);update();const observer=new ResizeObserver(update);observer.observe(header);return()=>observer.disconnect();},[]);
  useEffect(()=>{const onHash=()=>{setModule(location.hash.slice(1)||'dashboard');setNav(false);};window.addEventListener('hashchange',onHash);return()=>window.removeEventListener('hashchange',onHash);},[]);
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dataset.theme=dark?'dark':'light';try{localStorage.setItem('cepa-lang',lang);localStorage.setItem('cepa-theme',dark?'dark':'light');}catch{}},[lang,dark]);
  useEffect(()=>{const controller=new AbortController();sourceRequest.current=controller;fetch(`${import.meta.env.BASE_URL}data/observatory.json`,{signal:controller.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}: data/observatory.json`);return r.json();}).then(j=>{if(!controller.signal.aborted)setDataset(validateDataset(j) as Dataset);}).catch(e=>{if(e.name!=='AbortError')setLoadError(String(e));}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
  const directionRows=useMemo<TariffLine[]>(()=>filterRows(dataset.rows,{direction}),[dataset.rows,direction]);
  const baselines=useMemo(()=>availableBaselines(directionRows) as Baseline[],[directionRows]);
  useEffect(()=>{if(!baselines.includes(baseline))setBaseline('applied');},[baselines,baseline]);
  const groups=useMemo(()=>{const map=new Map<string,string>();directionRows.forEach(r=>{const code=r.code.slice(0,level);if(!map.has(code))map.set(code,level===8?r.description:`HS${level} ${code}`);});return [...map].sort(([a],[b])=>a.localeCompare(b));},[directionRows,level]);
  const rows=useMemo<TariffLine[]>(()=>filterRows(dataset.rows,{direction,query,prefix,change,baseline,year}),[dataset.rows,direction,query,prefix,change,baseline,year]);
  const selected=rows.find(r=>r.id===selectedId)||rows[0]||null;
  const allTrades=useMemo(()=>{const codes=new Set(rows.map(r=>r.code));return dataset.trade.filter(r=>r.direction===direction&&r.reporter===member&&(!prefix||r.code.startsWith(prefix))&&(!query.trim()||codes.has(r.code)));},[dataset.trade,direction,member,prefix,query,rows]);
  const trades=useMemo(()=>allTrades.filter(r=>r.year===tradeYear),[allTrades,tradeYear]);
  const p={rows,baseline,year,dark,t,id};
  const choose=(r:TariffLine)=>{setSelectedId(r.id);location.hash='commodities';};
  const mod=modules.find(m=>m[0]===module)||modules[0];
  const reset=()=>{setQuery('');setPrefix('');setChange('all');setLevel(2);};
  const showTable=['dashboard','tariffs','comparison','winners','timeline'].includes(module);
  const importFile=async(file:File|undefined)=>{if(!file)return;try{if(file.size>30*1024*1024)throw Error('Maximum 30 MB');const j=validateDataset(JSON.parse(await file.text())) as Dataset;sourceRequest.current?.abort();setLoading(false);setDataset({...j,status:'local-import-unverified'});setLoadError('');reset();}catch(e){setLoadError(String(e));}};
  return <div className="app"><a className="skip-link" href="#content">{id?'Ke konten utama':'Skip to main content'}</a>
  <aside className={nav?'sidebar open':'sidebar'}><a className="brand" href="#dashboard" aria-label="CEPA Observatory"><img className="flag-eu" src={`${import.meta.env.BASE_URL}eu-flag.svg`} alt={id?'Bendera Uni Eropa':'European Union flag'}/><span className="flag-id" aria-hidden="true"/><span className="brand-word">CEPA</span></a><nav aria-label={id?'Modul observatorium':'Observatory modules'}>{modules.map((m,i)=><a key={m[0]} href={'#'+m[0]} aria-current={mod[0]===m[0]?'page':undefined} onClick={()=>setNav(false)}><span className="nav-number">{String(i+1).padStart(2,'0')}</span>{m[id?2:1]}</a>)}</nav><div className="sidebar-bottom">{currentYear}</div></aside>
  <div className="workspace"><header ref={headerRef}><button className="menu-button" aria-label={t('menu')} aria-expanded={nav} onClick={()=>setNav(v=>!v)}>☰</button><div className="masthead"><h1>Indonesia–EU CEPA</h1><p>{t('subtitle')}</p></div><div className="preferences"><button aria-pressed={!id} onClick={()=>setLang('en')}>EN</button><button aria-pressed={id} onClick={()=>setLang('id')}>ID</button><span/><button onClick={()=>setDark(d=>!d)} aria-label={dark?t('light'):t('dark')}>{dark?'☀':'☾'} <span>{dark?t('light'):t('dark')}</span></button></div></header>
  <main id="content"><div className="page-heading"><h2>{mod[id?2:1]}</h2><span className="updated">{dataset.generatedAt?new Date(dataset.generatedAt).toISOString().slice(0,10):'2026-12-07'}</span></div>
  {module!=='preferences'&&<><DataNotice data={dataset} loading={loading} id={id}/>{loadError&&<div className="error" role="alert">{t('error')} {loadError}</div>}
  <section className="filters" aria-label={t('filter')}>
  <label>{t('direction')}<select aria-label={t('direction')} value={direction} onChange={e=>{setDirection(e.target.value);setBaseline(e.target.value==='EU-ID'&&dataset.rows.some(r=>r.jurisdiction==='ID'&&r.mfn2023)?'mfn2023':'applied');reset();setSelectedId('');}}><option value="ID-EU">Indonesia → EU</option><option value="EU-ID">EU → Indonesia</option></select></label>
  <label>{t('member')}<select aria-label={t('member')} value={member} onChange={e=>setMember(e.target.value)}>{members.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
  <label>{t('baseline')}<select aria-label={t('baseline')} value={baseline} onChange={e=>setBaseline(e.target.value as Baseline)}>{baselines.map(b=><option key={b} value={b}>{t(b)}</option>)}</select></label>
  <label>{t('year')}<select aria-label={t('year')} value={year} onChange={e=>setYear(+e.target.value)}>{Array.from({length:16},(_,i)=><option key={i} value={i}>{id?'Tahun':'Year'} {i}{i===0?' · '+(id?'mulai berlaku':'entry into force'):''}</option>)}</select></label>
  </section><p className="context-note">{t('scenario')} {t('memberNote')}</p><p className="context-note">{id?'Basis aktual: 15 Desember 2026, GSP jika terverifikasi; MFN jika GSP tidak berlaku. GSP Indonesia berakhir 1 Januari 2027. Data kosong tidak diganti tarif dasar. MFN resmi Indonesia yang terverifikasi adalah 1 Januari 2023, bukan 2026.':'Applied baseline: 15 December 2026, eligible GSP where verified; MFN where GSP is unavailable by law. Indonesia exits GSP on 1 January 2027. Missing rates are not replaced with the agreement base. For Indonesia, the independent official MFN snapshot is 1 January 2023, not 2026.'} <a href="https://eur-lex.europa.eu/eli/reg_del/2025/1951/oj/eng">EU 2025/1951 ↗</a></p>
  {!['origin','regulation','nontariff','data','methodology','preferences'].includes(module)&&<section className="product-filters"><label className="search">{t('search')}<input aria-label={t('search')} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="0901, coffee, footwear…"/></label><label>{t('level')}<select aria-label={t('level')} value={level} onChange={e=>{setLevel(+e.target.value);setPrefix('');}}>{[2,4,6,8].map(l=><option key={l} value={l}>{l===8?(direction==='ID-EU'?'CN8':'BTKI8'):'HS'+l}</option>)}</select></label><label className="group-filter">{t('group')}<select aria-label={t('group')} value={prefix} onChange={e=>setPrefix(e.target.value)}><option value="">{t('all')}</option>{groups.map(([c,d])=><option key={c} value={c}>{c} · {d.slice(0,110)}</option>)}</select></label><label>{t('change')}<select aria-label={t('change')} value={change} onChange={e=>setChange(e.target.value)}>{['all','reduction','increase','unchanged','nonComparable'].map(k=><option key={k} value={k}>{t(k)}</option>)}</select></label><button className="reset" onClick={reset}>{t('reset')}</button></section>}
  </>}
  {module==='preferences'&&<PreferenceExplorer id={id} rows={dataset.rows} initialCode={preferenceCode}/>}
  {module==='dashboard'&&<><Metrics {...p} trades={trades}/><div className="split"><Evolution {...p}/><Distribution {...p}/></div></>}
  {module==='tariffs'&&<Distribution {...p}/>}
  {module==='comparison'&&<><Metrics {...p} trades={trades}/><Commodity {...p} selected={selected} onSelect={r=>setSelectedId(r.id)}/></>}
  {module==='winners'&&<><Distribution {...p}/><p className="note">{id?'Urutan berdasarkan pengurangan tarif, bukan estimasi kesejahteraan perusahaan atau pekerja. Kenaikan terhadap GSP dapat terjadi meskipun tarif lebih rendah dari MFN.':'Ranked by tariff reduction, not estimated welfare for firms or workers. Increases relative to GSP can coexist with reductions relative to MFN.'}</p><Sectors {...p}/></>}
  {module==='commodities'&&<><Commodity {...p} selected={selected} onSelect={r=>setSelectedId(r.id)}/>{selected&&selected.jurisdiction==='EU'&&<button onClick={()=>{setPreferenceCode(selected.code);location.hash='preferences';}}>{id?'Lihat pemanfaatan GSP historis':'View historical GSP utilisation'} ↗</button>}{selected&&<button onClick={()=>{setSelectedId(selected.id);location.hash='origin';}}>{id?'Lihat aturan asal produk':'View product origin rule'} ↗</button>}</>}
  {module==='sectors'&&<Sectors {...p}/>}
  {module==='timeline'&&<><Evolution {...p}/><section className="panel"><h2>{t('dutyFree')}</h2><div className="table-scroll"><table><thead><tr><th>{t('year')}</th><th>{t('dutyFree')}</th><th>{t('average')}</th><th>{t('coverage')}</th></tr></thead><tbody>{Array.from({length:16},(_,y)=>{const s=summary(rows,baseline,y);return <tr key={y}><td>{y}</td><td>{s.dutyFree}</td><td>{s.averageAfter==null?'—':s.averageAfter.toFixed(2)+'%'}</td><td>{s.coverage==null?'—':s.coverage.toFixed(1)+'%'}</td></tr>;})}</tbody></table></div></section></>}
  {['trade','weighted'].includes(module)&&<><label className="trade-year">{t('tradeYear')}<select aria-label={t('tradeYear')} value={tradeYear} onChange={e=>setTradeYear(+e.target.value)}>{Array.from({length:12},(_,i)=>2015+i).map(y=><option key={y}>{y}</option>)}</select></label><Trade {...p} trades={trades} history={allTrades} mode={module==='trade'?'trade':'weighted'}/></>}
  {module==='impact'&&<Impact {...p} selected={selected} onSelect={r=>setSelectedId(r.id)}/>}
  {module==='origin'&&<OriginExplorer id={id} rows={directionRows} direction={direction} initialCode={directionRows.find(r=>r.id===selectedId)?.code}/>}{module==='regulation'&&<Regulation id={id}/>}{module==='nontariff'&&<NonTariff id={id}/>}{module==='methodology'&&<><Methodology id={id}/><SourceList dataset={dataset} id={id}/></>}
  {module==='data'&&<><Coverage dataset={dataset} t={t}/><section className="panel"><h2>{t('assumptions')}</h2><ul>{dataset.limitations.map(l=><li key={l}>{l}</li>)}</ul><div className="actions"><button onClick={()=>downloadBlob(JSON.stringify(dataset,null,2),'cepa-observatory.json','application/json')}>{t('download')} ↓</button><label className="import-label">{t('load')}<input type="file" accept=".json,application/json" onChange={e=>importFile(e.target.files?.[0])}/></label></div><p className="note">{id?'Impor hanya diproses di browser. Tidak dikirim atau disimpan ke server.':'Imports are processed in this browser only. They are not uploaded or saved to a server.'}</p></section><SourceList dataset={dataset} id={id}/></>}
  {showTable&&<TariffTable rows={module==='winners'?[...rows].sort((a,b)=>(compare(a,baseline,year).delta??Infinity)-(compare(b,baseline,year).delta??Infinity)):rows} baseline={baseline} year={year} t={t} onSelect={choose}/>}
  <footer><span className="footer-credit">Indonesia-EU CEPA observatory. Created by Hengky Kurniawan. Submit error and mistake to hengky (at) gmail dot com</span><a href="#methodology">{t('assumptions')} ↗</a><a href="#data">{t('dataCoverage')} ↗</a></footer>
  </main></div></div>;
}
function SourceList({dataset,id}:{dataset:Dataset;id:boolean}) {
  const all:Source[]=[...dataset.sources,...sources.filter(s=>!dataset.sources.some(x=>x.id===s.id))];
  return <section className="panel sources"><h2>{id?'Sumber dan jejak audit':'Sources and audit trail'}</h2><div className="table-scroll"><table><thead><tr>{(id?['Sumber','Status','Tanggal pengambilan','Hash SHA-256']:['Source','Status','Retrieved','SHA-256']).map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{all.map(s=><tr key={s.id}><td><a href={s.url} target="_blank" rel="noreferrer">{s.title} ↗</a>{s.error&&<small>{s.error}</small>}</td><td>{s.status}</td><td>{s.retrieved_at?.slice(0,10)||'—'}</td><td className="hash">{s.sha256||'—'}</td></tr>)}</tbody></table></div></section>;
}
