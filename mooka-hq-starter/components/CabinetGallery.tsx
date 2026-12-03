'use client';

import {useEffect,useMemo,useState,useRef} from 'react';
import Link from 'next/link';
import {collections,stages,formats,classify,money,type CollectionId,type Stage,type Format,type Stone,type Photo} from '../lib/catalog';
import './cabinet-gallery.css';
import type {DemoStone} from '../lib/demo-catalog';

type CatalogPage={connected:boolean;nodes:Stone[];pageInfo:{hasNextPage:boolean;endCursor:string|null}};
type Detail={id:string;title:string;description:string;productType:string;availableForSale:boolean;images:{nodes:Photo[]};media:{nodes:{__typename:string;sources?:{url:string;mimeType:string}[];previewImage?:Photo}[]};variants:{nodes:{id:string;title:string;availableForSale:boolean;price:{amount:string;currencyCode:string}}[]}};
const PAGE=24;

export function CabinetGallery({initial,demoData,embedded=false}:{initial:CollectionId;demoData?:DemoStone[];embedded?:boolean}){
 const Wrapper=embedded?'section':'main';
 const [collection,setCollection]=useState<CollectionId>(initial);
 const [stage,setStage]=useState<Stage>('all');
 const [format,setFormat]=useState<Format>('all');
 const [query,setQuery]=useState('');
 const [stones,setStones]=useState<Stone[]>(()=>demoData?.filter(s=>initial==='all'||s.collections.nodes.some(c=>c.handle===initial))??[]);
 const [cursor,setCursor]=useState<string|null>(null);
 const [hasMore,setHasMore]=useState(false);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>(demoData?'ready':'loading');
 const [limit,setLimit]=useState(PAGE);
 const [moreLoading,setMoreLoading]=useState(false);
 const [selected,setSelected]=useState<Stone|null>(null);
 const requestId=useRef(0);
 const detailRef=useRef<HTMLDialogElement>(null);
 const specimenRef=useRef<HTMLDivElement>(null);
 const sourceRef=useRef<HTMLButtonElement|null>(null);
 const trayScroll=useRef(0);
 const restoreTray=useRef(false);
 useEffect(()=>{
  if(!embedded)return;
  const scroller=specimenRef.current?.closest('dialog')??sourceRef.current?.closest('dialog');
  if(selected){if(scroller)scroller.scrollTop=0;specimenRef.current?.focus({preventScroll:true})}
  else if(restoreTray.current){restoreTray.current=false;if(scroller)scroller.scrollTop=trayScroll.current;sourceRef.current?.focus({preventScroll:true})}
 },[embedded,selected]);
 const current=collections.find(c=>c.id===collection)!;

 useEffect(()=>{
  const controller=new AbortController();const id=++requestId.current;
  if(demoData){setStones(demoData.filter(s=>collection==='all'||s.collections.nodes.some(c=>c.handle===collection)));setCursor(null);setHasMore(false);setStatus('ready');setLimit(PAGE);setMoreLoading(false);return()=>controller.abort()}
  setStones([]);setCursor(null);setHasMore(false);setStatus('loading');setLimit(PAGE);setMoreLoading(false);
  (async()=>{
   try{
    const response=await fetch('/api/catalog?collection='+encodeURIComponent(collection),{signal:controller.signal});
    const data:CatalogPage=await response.json();
    if(!response.ok||!data.connected)throw Error('catalog unavailable');
    if(id!==requestId.current)return;
    setStones(data.nodes);setCursor(data.pageInfo.endCursor);setHasMore(data.pageInfo.hasNextPage);setStatus('ready');
   }catch(e){if(!controller.signal.aborted&&id===requestId.current)setStatus('error')}
  })();
  return()=>controller.abort();
 },[collection,demoData]);

 const visible=useMemo(()=>stones.filter(s=>{
  const kind=classify(s.productType);
  // Only opal listings from the publishing taxonomy belong in the gallery.
  if(kind.stage==='all'&&!s.collections.nodes.some(c=>['crystal','matrix','hard-matrix','premium'].includes(c.handle)))return false;
  if(stage!=='all'&&kind.stage!==stage)return false;
  if(format!=='all'&&kind.format!==format)return false;
  const q=query.trim().toLowerCase();
  return !q||[s.title,s.description,s.productType].some(x=>x.toLowerCase().includes(q));
 }),[stones,stage,format,query]);

 useEffect(()=>{setLimit(PAGE)},[stage,format,query]);

 // Fetch subsequent pages on demand until the requested display page is full.
 // This makes filtering/search work across the whole selected Shopify collection.
 useEffect(()=>{
  if(status!=='ready'||!hasMore||!cursor||moreLoading||visible.length>=limit)return;
  const id=requestId.current;
  const controller=new AbortController();
  setMoreLoading(true);
  (async()=>{
   try{
    const response=await fetch('/api/catalog?collection='+encodeURIComponent(collection)+'&after='+encodeURIComponent(cursor),{signal:controller.signal});
    const data:CatalogPage=await response.json();
    if(!response.ok||!data.connected)throw Error('catalog unavailable');
    if(id!==requestId.current)return;
    setStones(old=>{const ids=new Set(old.map(s=>s.id));return [...old,...data.nodes.filter(s=>!ids.has(s.id))]});
    setCursor(data.pageInfo.endCursor);setHasMore(data.pageInfo.hasNextPage&&data.pageInfo.endCursor!==cursor);
   }catch{if(id===requestId.current){setHasMore(false);setStatus('error')}}
   finally{if(id===requestId.current)setMoreLoading(false)}
  })();
 },[status,hasMore,cursor,moreLoading,visible.length,limit,collection]);

 function choose(id:CollectionId){
  if(id===collection)return;
  setCollection(id);setStage('all');setFormat('all');setQuery('');
  window.history.replaceState(null,'','/opal-sales/collection?collection='+id);
 }
 function chooseStage(id:Stage){setStage(id);if(id==='cut')setFormat('all')}
 function openStone(stone:Stone,source:HTMLButtonElement){
  sourceRef.current=source;
  if(embedded)trayScroll.current=source.closest('dialog')?.scrollTop??0;
  setSelected(stone);if(!embedded)detailRef.current?.showModal()
 }
 function returnToTray(){restoreTray.current=true;setSelected(null)}

 return <Wrapper className={"cabinet-gallery"+(embedded?" cabinet-gallery--embedded":"")}>
   <header className="cabinet-masthead">
    <Link href="/opal-sales" className="cabinet-return"><span>Return to showroom</span></Link>
    <Link href="/" className="cabinet-brand">MOOKA BOYS</Link>
    <span className="cabinet-location">ANDAMOOKA · SOUTH AUSTRALIA</span>
   </header>
   <section className="cabinet-intro">
    <p className="cabinet-eyebrow">ANDAMOOKA / THE COLLECTION</p>
    <h1>{collection==='all'?'THE OPAL COLLECTION':current.label.toUpperCase()}</h1>
    <p className="cabinet-subtitle">{demoData?'Showroom preview · demonstration listings only':'Explore the stones, one at a time.'}</p>
   </section>
   <nav className="cabinet-tray-nav" aria-label="Display cabinet collections">
    {collections.map((c,i)=><button key={c.id} type="button" className="cabinet-tray-link" aria-current={collection===c.id?'page':undefined} onClick={()=>choose(c.id)}>
      <small>{String(i+1).padStart(2,'0')}</small><span>{c.label}</span>
    </button>)}
   </nav>
   <div className="cabinet-toolbar">
    <nav className="cabinet-stage-nav" aria-label="Stone preparation">{stages.map(s=><button type="button" key={s.id} aria-pressed={stage===s.id} onClick={()=>chooseStage(s.id)}>{s.label}</button>)}</nav>
    {stage!=='cut'&&<nav className="cabinet-format-nav" aria-label="Stone lot type">{formats.map(f=><button type="button" key={f.id} aria-pressed={format===f.id} onClick={()=>setFormat(f.id)}>{f.label}</button>)}</nav>}
    <label className="cabinet-search"><span className="sr-only">Search this collection</span><input type="search" placeholder="Find a stone…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
   </div>
   <section className="cabinet-velvet" aria-label={current.description} hidden={embedded&&!!selected}>
    <div className="cabinet-inventory-line"><span>{current.description}</span><span aria-live="polite">{status==='loading'?'Opening the cabinet…':visible.length+' '+(visible.length===1?'listing':'listings')+(hasMore?'+':'')}</span></div>
    {status==='loading'&&<div className="cabinet-empty" role="status"><p>Opening the collection</p><span>Retrieving the latest available stones.</span></div>}
    {status==='error'&&<div className="cabinet-notice" role="status"><p>The collection is temporarily unavailable.</p><button onClick={()=>window.location.reload()}>Try again</button></div>}
    {status==='ready'&&!visible.length&&!hasMore&&!moreLoading&&<div className="cabinet-empty"><span className="cabinet-empty-index">THE COLLECTION</span><p>{query||stage!=='all'||format!=='all'?'No matching stones':'Coming soon'}</p><span>{query||stage!=='all'||format!=='all'?'Try another stage or format.':'New opals will be displayed here when available.'}</span>{(query||stage!=='all'||format!=='all')&&<button onClick={()=>{setQuery('');setStage('all');setFormat('all')}}>Clear filters</button>}</div>}
    {visible.length>0&&<div className="cabinet-stones">{visible.slice(0,limit).map(s=><button type="button" className="cabinet-stone" key={s.id} onClick={e=>openStone(s,e.currentTarget)}>
      <div className="cabinet-stone-photo">{s.featuredImage?<img src={s.featuredImage.url} alt={s.featuredImage.altText||s.title} loading="lazy"/>:<span>Photography pending</span>}</div>
      <div className="cabinet-stone-meta"><small>{s.productType||'OPAL'}</small><h2>{s.title}</h2><p>{money(s.priceRange.minVariantPrice.amount,s.priceRange.minVariantPrice.currencyCode)}{demoData?<span> · PREVIEW</span>:!s.availableForSale&&<span> · SOLD</span>}</p></div>
    </button>)}</div>}
    {moreLoading&&<p className="cabinet-loading-more" role="status">Checking the remaining stones…</p>}
    {!moreLoading&&(visible.length>limit||hasMore)&&<button type="button" className="cabinet-more" onClick={()=>setLimit(n=>n+PAGE)}>View more stones</button>}
   </section>
   <footer className="cabinet-footer"><Link href="/opal-sales">Back to showroom</Link><span>MOOKA BOYS / ANDAMOOKA</span></footer>
   {embedded&&selected&&<div ref={specimenRef} className="cabinet-specimen-focus" tabIndex={-1} role="region" aria-label={"Inspect "+selected.title} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();returnToTray()}}}>
    <StoneDetail embedded key={selected.id} stone={selected} demo={demoData?.find(s=>s.id===selected.id)} close={returnToTray}/>
   </div>}
   {!embedded&&<dialog ref={detailRef} className="cabinet-detail" onClose={()=>setSelected(null)} onClick={e=>{if(e.target===e.currentTarget)detailRef.current?.close()}}>
    {selected&&<StoneDetail embedded={embedded} key={selected.id} stone={selected} demo={demoData?.find(s=>s.id===selected.id)} close={()=>detailRef.current?.close()}/>}
   </dialog>}
 </Wrapper>
}

function StoneDetail({stone,close,demo,embedded=false}:{stone:Stone;close:()=>void;demo?:DemoStone;embedded?:boolean}){
 const [detail,setDetail]=useState<Detail|null>(demo??null);
 const [photo,setPhoto]=useState(0);
 const [variantId,setVariantId]=useState('');
 const [loading,setLoading]=useState(!demo);
 const [error,setError]=useState('');
 const [buying,setBuying]=useState(false);
 useEffect(()=>{
  if(demo)return;
  const c=new AbortController();
  (async()=>{try{
   const r=await fetch('/api/catalog/'+encodeURIComponent(stone.handle),{signal:c.signal});
   if(!r.ok)throw Error();
   const d:Detail=await r.json();setDetail(d);
  }catch{if(!c.signal.aborted)setError('Full details are temporarily unavailable. Please try again.')}
  finally{if(!c.signal.aborted)setLoading(false)}})();
  return()=>c.abort();
 },[stone.handle,demo]);
 const photos=detail?.images.nodes.length?detail.images.nodes:stone.featuredImage?[stone.featuredImage]:[];
 const variants=detail?.variants.nodes??stone.variants.nodes;
 const active=variants.find(v=>v.id===variantId)??variants.find(v=>v.availableForSale)??variants[0];
 const price=active?.price??stone.priceRange.minVariantPrice;
 const video=detail?.media.nodes.find(m=>m.__typename==='Video'&&m.sources?.some(s=>s.mimeType==='video/mp4'))?.sources?.find(s=>s.mimeType==='video/mp4');
 async function checkout(){
  if(demo||!active?.availableForSale||buying)return;setBuying(true);setError('');
  try{
   const r=await fetch('/api/catalog/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:active.id})});
   const d=await r.json();if(!r.ok||!d.checkout)throw Error(d.error||'Checkout unavailable');
   window.location.assign(d.checkout);
  }catch(e){setError(e instanceof Error?e.message:'Checkout unavailable');setBuying(false)}
 }
 return <article className="cabinet-detail-content">
   <button className="cabinet-close" type="button" onClick={close}>{embedded?"Back to specimens":"Close ×"}</button>
   <div className="cabinet-detail-media">
    {photos[photo]?<img className="cabinet-detail-main-photo" src={photos[photo].url} alt={photos[photo].altText||stone.title}/>:<p>Photography pending</p>}
    {embedded&&photos.length>1&&<div className="cabinet-photo-nav" aria-label="Specimen photographs"><button type="button" aria-label="Previous photograph" onClick={()=>setPhoto(i=>(i+photos.length-1)%photos.length)}>Previous</button><span aria-live="polite">{photo+1} / {photos.length}</span><button type="button" aria-label="Next photograph" onClick={()=>setPhoto(i=>(i+1)%photos.length)}>Next</button></div>}
    {photos.length>1&&<div className="cabinet-thumbnails">{photos.map((p,i)=><button type="button" key={p.url} aria-label={'View image '+(i+1)} aria-pressed={photo===i} onClick={()=>setPhoto(i)}><img src={p.url} alt=""/></button>)}</div>}
    {video&&<video src={video.url} controls playsInline preload="metadata"/>}
   </div>
   <section className="cabinet-detail-info">
    <p className="cabinet-eyebrow">{stone.productType||'MOOKA BOYS / OPAL'}</p>
    <h2>{stone.title}</h2><p className="cabinet-detail-price">{money(price.amount,price.currencyCode)}</p>
    <p className="cabinet-description">{detail?.description??stone.description}</p>
    {variants.length>1&&<label className="cabinet-variant">Select option<select value={active?.id??''} onChange={e=>setVariantId(e.target.value)}>{variants.map(v=><option key={v.id} value={v.id} disabled={!v.availableForSale}>{v.title}{!v.availableForSale?' — Sold':''}</option>)}</select></label>}
    {loading&&<p className="cabinet-muted">Loading stone details…</p>}
    {error&&<p role="alert" className="cabinet-error">{error}</p>}
    {!demo&&active?.availableForSale?<button className="cabinet-buy" type="button" disabled={buying} onClick={checkout}>{buying?'Opening checkout…':embedded?'CLAIM THIS OPAL':'Purchase this stone'}</button>:<>{demo&&embedded&&<button className="cabinet-buy" type="button" disabled>CLAIM THIS OPAL</button>}<p className="cabinet-muted">{demo?'Preview only — purchases disabled':'Currently unavailable'}</p></>}
    {!demo&&<p className="cabinet-muted">Secure checkout via Shopify.</p>}
   </section>
 </article>
}
