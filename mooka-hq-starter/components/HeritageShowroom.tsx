'use client';
import {useEffect,useRef,useState,type MouseEvent,type CSSProperties,type TouchEvent} from 'react';
import Link from 'next/link';
import {collections,type CollectionId} from '../lib/catalog';
import './heritage-showroom.css';
import {CabinetGallery} from './CabinetGallery';
import type {DemoStone} from '../lib/demo-catalog';

type Exhibit='field-map'|'relics'|'photographs';
const details:Record<Exhibit,{label:string;title:string;description:string}>={
 'field-map':{label:'02 / THE FIELDS',title:'Where it begins.',description:'Coming soon'},
 relics:{label:'03 / MINING HERITAGE',title:'Tools of the trade.',description:'Coming soon'},
 photographs:{label:'04 / ANDAMOOKA',title:'A place like no other.',description:'Coming soon'}
};

/* Approved illuminated timber incision; independent of the locked room master. */
function IlluminatedM(){
 return <img className="heritage-photographic-sign" src="/assets/heritage-sign-outline.webp" alt="Mooka Boys illuminated timber incision" draggable={false}/>;
}

const trayCentres:Record<CollectionId,number>={crystal:34,matrix:41.45,all:50.1,'hard-matrix':58.55,premium:66.05};
const portraitTrayCentres:Record<CollectionId,number>={crystal:31.3,matrix:39.5,all:50.1,'hard-matrix':60.3,premium:68.8};
const portraitMedia='(max-width: 800px) and (orientation: portrait)';

export function HeritageShowroom({demoData}:{demoData?:DemoStone[]}={}){
 const [cabinetLit,setCabinetLit]=useState(false);
 const [activeTray,setActiveTray]=useState<CollectionId|null>(null);
 const [entering,setEntering]=useState(false);
 const [openTray,setOpenTray]=useState<CollectionId|null>(null);
 const [cameraTray,setCameraTray]=useState<CollectionId>('matrix');
 const matrixDialog=useRef<HTMLDialogElement>(null);
 const exitTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [closing,setClosing]=useState(false);
 useEffect(()=>()=>{if(exitTimer.current)clearTimeout(exitTimer.current)},[]);
 function closeMatrix(){
  if(exitTimer.current||!matrixDialog.current?.open)return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){matrixDialog.current.close();return}
  setClosing(true);
  exitTimer.current=setTimeout(()=>{exitTimer.current=null;matrixDialog.current?.close()},460)
 }
 function resetMatrix(){
  if(exitTimer.current){clearTimeout(exitTimer.current);exitTimer.current=null}
  setClosing(false);setOpenTray(null);setEntering(false);setCabinetLit(false);setActiveTray(null)
 }
 const touchStart=useRef<{x:number;y:number;tray:CollectionId|null}|null>(null);
 const ignoreClickUntil=useRef(0);
 function startSwipe(e:TouchEvent<HTMLDivElement>){
  if(!window.matchMedia(portraitMedia).matches||e.touches.length!==1)return;
  const hit=(e.target as HTMLElement).closest<HTMLElement>('.heritage-tray,.heritage-hotspot--collection');
  if(!hit)return;
  const p=e.touches[0];touchStart.current={x:p.clientX,y:p.clientY,tray:(hit.dataset.tray as CollectionId)||null};
 }
 function endSwipe(e:TouchEvent<HTMLDivElement>){
  const start=touchStart.current;touchStart.current=null;if(!start||!e.changedTouches.length||entering)return;
  const p=e.changedTouches[0],dx=p.clientX-start.x,dy=p.clientY-start.y;
  if(Math.abs(dx)<24||Math.abs(dx)<Math.abs(dy)*1.3)return;
  ignoreClickUntil.current=Date.now()+450;
  const index=collections.findIndex(t=>t.id===(activeTray??start.tray??'all'));
  const next=collections[Math.max(0,Math.min(collections.length-1,index+(dx<0?1:-1)))];
  light(next.id);
 }
 function light(tray:CollectionId|null){if(!entering){setCabinetLit(true);setActiveTray(tray)}}
 function extinguish(){if(!entering){setCabinetLit(false);setActiveTray(null)}}
 function enter(e:MouseEvent<HTMLAnchorElement>,tray:CollectionId){
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();if(entering||Date.now()<ignoreClickUntil.current)return;
  setCabinetLit(true);setActiveTray(tray);setEntering(true);setCameraTray(tray);setOpenTray(tray);
  matrixDialog.current?.showModal();
 }
 const lightStyle={'--tray-light-x':(activeTray?trayCentres[activeTray]:50.1)+'%','--portrait-tray-light-x':(activeTray?portraitTrayCentres[activeTray]:50.1)+'%','--camera-x':trayCentres[cameraTray]+'%','--portrait-camera-x':portraitTrayCentres[cameraTray]+'%'} as CSSProperties;
 const dialog=useRef<HTMLDialogElement>(null);
 const menu=useRef<HTMLDialogElement>(null);
 const [menuOpen,setMenuOpen]=useState(false);
 function openMenu(){extinguish();menu.current?.showModal();setMenuOpen(true)}
 function closeMenu(){menu.current?.close();setMenuOpen(false)}
 const [exhibit,setExhibit]=useState<Exhibit>('field-map');
 function open(which:Exhibit){closeMenu();setExhibit(which);dialog.current?.showModal()}
 const d=details[exhibit];
 return <main className="immersive-hq">
  <section className={"immersive-hq__hero heritage-scene"+(openTray&&!closing?" heritage-scene--matrix-open":"")} aria-label="Mooka Boys Heritage Obsidian — Opal Showroom">
   <div className={"heritage-stage"+(cabinetLit?" heritage-stage--cabinet-lit":"")+(activeTray?" heritage-stage--tray-lit":"")+(entering?" heritage-stage--entering":"")} style={lightStyle} onTouchStart={startSwipe} onTouchEnd={endSwipe} onTouchCancel={()=>{touchStart.current=null}}>
    <picture><source media={portraitMedia} srcSet="/assets/heritage-portrait-1080.webp 1080w, /assets/heritage-portrait-1536.webp 1536w" sizes="100vw"/><source media="(max-width:800px)" srcSet="/assets/heritage-obsidian-1920.webp"/><img className="heritage-master" src="/assets/heritage-obsidian-3840.webp" alt="Exposed Andamooka dugout rock, dark timber gallery, mining artefacts and empty glass opal display cases" fetchPriority="high"/></picture>
    <IlluminatedM/>
    <picture className="heritage-cabinet-light" aria-hidden="true"><source media={portraitMedia} srcSet="/assets/heritage-portrait-1080.webp 1080w, /assets/heritage-portrait-1536.webp 1536w" sizes="100vw"/><source media="(max-width:800px)" srcSet="/assets/heritage-obsidian-1920.webp"/><img src="/assets/heritage-obsidian-3840.webp" alt="" draggable={false}/></picture>
    <div className="heritage-cabinet-wash" aria-hidden="true"/>
    <div className="heritage-tray-beam" aria-hidden="true"/>
    <div className="heritage-tray-pool" aria-hidden="true"/>
    <Link href="/opal-sales/collection" className="heritage-hotspot heritage-hotspot--collection" aria-label="Browse the entire opal collection" onPointerEnter={e=>{if(e.pointerType!=='touch')light(null)}} onPointerLeave={e=>{if(e.pointerType!=='touch')extinguish()}} onFocus={()=>light(null)} onBlur={extinguish} onClick={e=>enter(e,'all')}><span>THE COLLECTION</span></Link>
    {collections.map((tray,i)=><Link key={tray.id} href={'/opal-sales/collection?collection='+tray.id} className={'heritage-tray heritage-tray--'+tray.id+(activeTray===tray.id?' heritage-tray--active':'')} data-tray={tray.id} aria-label={'Tray '+(i+1)+': '+tray.label} onPointerEnter={e=>{if(e.pointerType!=='touch')light(tray.id)}} onPointerLeave={e=>{if(e.pointerType!=='touch')extinguish()}} onFocus={()=>light(tray.id)} onBlur={extinguish} onClick={e=>enter(e,tray.id)}><span>{tray.label}</span></Link>)}
    <button type="button" className="heritage-hotspot heritage-hotspot--map" onClick={()=>open('field-map')} aria-label="Explore the opal field map"><span>THE FIELDS</span></button>
    <button type="button" className="heritage-hotspot heritage-hotspot--relics" onClick={()=>open('relics')} aria-label="Explore mining relics"><span>MINING HERITAGE</span></button>
    <button type="button" className="heritage-hotspot heritage-hotspot--photos" onClick={()=>open('photographs')} aria-label="Explore Andamooka photographs"><span>ANDAMOOKA</span></button>
    <button type="button" className="heritage-hotspot heritage-hotspot--photos-right" onClick={()=>open('photographs')} aria-label="Explore Andamooka photographs on the right wall"><span>ANDAMOOKA</span></button>
   </div>
   <button type="button" className="heritage-hamburger" aria-label="Open showroom navigation" aria-expanded={menuOpen} aria-controls="heritage-menu" onClick={openMenu}>
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 9h22M5 16h22M5 23h22"/></svg>
   </button>
   <div className="heritage-bottom"><div><p>ANDAMOOKA / BELOW GROUND</p><h1>OPAL SHOWROOM</h1></div></div>
  </section>
  <dialog ref={matrixDialog} className={"matrix-tray-dialog"+(closing?" matrix-tray-dialog--closing":"")} onCancel={e=>{e.preventDefault();closeMatrix()}} aria-label={(collections.find(t=>t.id===openTray)?.label??"Opal")+" specimen tray"} onClose={resetMatrix}>
   <div className="matrix-tray-shell"><button type="button" className="matrix-tray-back" onClick={closeMatrix}>Return to showroom</button>
    {openTray&&<CabinetGallery key={openTray} initial={openTray} demoData={demoData} embedded/>}
   </div>
  </dialog>
  <dialog ref={menu} id="heritage-menu" className="heritage-menu" aria-labelledby="heritage-menu-title" onClose={()=>setMenuOpen(false)} onClick={e=>{if(e.target===e.currentTarget)closeMenu()}}>
   <div className="heritage-menu-content">
    <button className="heritage-menu-close" type="button" aria-label="Close navigation" onClick={closeMenu}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 8l16 16M24 8L8 24"/></svg></button>
    <p className="heritage-menu-eyebrow">ANDAMOOKA / BELOW GROUND</p>
    <h2 id="heritage-menu-title">EXPLORE</h2>
    <nav className="heritage-menu-group" aria-label="Opal collections">
     <p>THE COLLECTION</p>
     {collections.map(tray=><Link key={tray.id} href={'/opal-sales/collection?collection='+tray.id} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;closeMenu();enter(e,tray.id)}}>{tray.label}</Link>)}
    </nav>
    <nav className="heritage-menu-group" aria-label="Showroom exhibits">
     <p>THE SHOWROOM</p>
     <button type="button" onClick={()=>open('field-map')}>Field map</button>
     <button type="button" onClick={()=>open('relics')}>Mining heritage</button>
     <button type="button" onClick={()=>open('photographs')}>Photographs</button>
    </nav>
    <nav className="heritage-menu-group" aria-label="Other Mooka Boys destinations">
     <p>ABOVE GROUND</p>
     {[{label:'HQ',href:'/'},{label:'Workshop',href:'/workshop'},{label:'Shed',href:'/shed'},{label:'Fire Pit',href:'/fire-pit'}].map(d=><Link key={d.href} href={d.href} onClick={closeMenu}>{d.label}</Link>)}
    </nav>
   </div>
  </dialog>
  <dialog ref={dialog} className="heritage-dialog" aria-labelledby="heritage-dialog-title" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
   <div className="heritage-dialog-inner"><button className="heritage-close" aria-label="Close exhibit" onClick={()=>dialog.current?.close()}>×</button><small>{d.label}</small><h2 id="heritage-dialog-title">{d.title}</h2><p>{d.description}</p><button className="heritage-cta" onClick={()=>dialog.current?.close()}>Back to showroom</button><Link href="/">Return to HQ</Link></div>
  </dialog>
  <style jsx global>{`
   .matrix-tray-dialog--closing[open]{animation:mooka-drawer-return .45s cubic-bezier(.55,0,.8,.4) both;pointer-events:none}
   .matrix-tray-dialog--closing::backdrop{animation:mooka-shade-return .45s ease both}
   @keyframes mooka-drawer-return{from{opacity:1;transform:perspective(850px) translate3d(0,0,0) rotateX(0) scale(1)}to{opacity:0;transform:perspective(850px) translate3d(0,75%,0) rotateX(16deg) scale(.82)}}
   @keyframes mooka-shade-return{from{opacity:1}to{opacity:0}}
   @media(prefers-reduced-motion:reduce){.matrix-tray-dialog--closing[open],.matrix-tray-dialog--closing::backdrop{animation:none}}
  `}</style>
 </main>
}
