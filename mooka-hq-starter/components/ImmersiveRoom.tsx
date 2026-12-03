'use client';

import Link from 'next/link';
import {useEffect,useRef,useState,type CSSProperties,type TouchEvent} from 'react';
import './heritage-showroom.css';
import {MachineInspection,type WorkshopMachine} from './MachineInspection';

type WorkshopFilm={title:string;src?:string;poster?:string;captions?:string};
type Item={id:string;label:string;title:string;description:string;rect:readonly [number,number,number,number];action?:{label:string;href:string};film?:WorkshopFilm;machine?:WorkshopMachine};
export type RoomScene={id:string;title:string;eyebrow:string;alt:string;master:string;mobile:string;items:readonly Item[]};

// Percent positions registered to the approved 3584 x 2016 landscape master
// (review thumbnail 448 x 252). Every device uses the same image geometry.
const rect=(x:number,y:number,w:number,h:number):readonly [number,number,number,number]=>[x/448*100,y/252*100,w/448*100,h/252*100];
const workshop:RoomScene={
 id:'workshop',title:'WORKSHOP',eyebrow:'ANDAMOOKA / THE WORKSHOP',
 alt:'An open-front Andamooka workshop with two cabbing machines, partner plaques, tools, a whiteboard and a research desk with a specimen display, teal-lit scanning equipment and computer.',
 master:'/assets/workshop-master-3584.webp',mobile:'/assets/workshop-master-1920.webp',
 items:[
  {id:'highland-park',label:'HIGHLAND PARK',title:'Highland Park Lapidary Co.',description:'Lapidary equipment for shaping and polishing opal. Explore the cabbing machines on the workbench.',rect:rect(48,68,54,37)},
  {id:'flatlap',label:'FLATLAP',title:'Flatlap',description:'Lapidary supplies and consumables for the steps between rough material and a finished stone.',rect:rect(103,77,61,23),action:{label:'Buy now',href:'https://www.flatlap.com.au/'}},
  {id:'cabbing-left',label:'CB8V',title:'Highland Park CB8V',description:'Eight-inch variable-speed six-wheel cabbing machine.',rect:rect(29,106,83,48),machine:{
   model:'CB8V',subheading:'8-inch variable-speed cabbing machine',
   description:'The larger Highland Park machine in the Mooka Boys workshop, used for grinding, shaping and polishing opal.',
   wheelSpec:'6 × 8-inch wheels',motorSpec:'1 HP motor',
   purchaseUrl:'https://www.flatlap.com.au/30507/HP-Cabbing-Arbor-8%27%27-x-6-Wheel-304-Stainless-DC-Brushless/pd.php',
   videos:[],reviews:[],finishedOpals:[]
  }},
  {id:'cabbing-right',label:'CB6V',title:'Highland Park CB6V',description:'Six-inch variable-speed six-wheel cabbing machine.',rect:rect(114,107,72,47),machine:{
   model:'CB6V',subheading:'6-inch variable-speed cabbing machine',
   description:'The smaller Highland Park machine in the Mooka Boys workshop, used for grinding, shaping and polishing opal.',
   wheelSpec:'6 × 6-inch wheels',motorSpec:'½ HP brushless DC motor',
   purchaseUrl:'https://www.flatlap.com.au/30500V/Highland-Park-Cabbing-Machine-CB6V-6%27%27-x-6-wheels-complete-_dash_-Variable-Speed/pd.php',
   videos:[],reviews:[],finishedOpals:[]
  }},
  {id:'tools',label:'TOOLS OF THE TRADE',title:'Tools of the trade',description:'Coming soon.',rect:rect(174,65,52,80)},
  {id:'whiteboard',label:'THE WHITEBOARD',title:'On the whiteboard',description:'Coming soon.',rect:rect(234,76,79,56)},
  {id:'specimens',label:'SPECIMENS',title:'The specimen display',description:'Coming soon.',rect:rect(320,96,29,51)},
  {id:'scanning',label:'SCANNING STATION',title:'The scanning station',description:'Coming soon.',rect:rect(352,113,44,40)},
  {id:'research',label:'DIGITAL RESEARCH',title:'Digital research',description:'Coming soon.',rect:rect(397,117,37,36)}
 ]
};
const destinations=[{label:'The compound',href:'/'},{label:'HQ',href:'/hq'},{label:'Workshop',href:'/workshop'},{label:'Shed',href:'/shed'},{label:'Opal showroom',href:'/opal-sales'},{label:'Fire pit',href:'/fire-pit'}];
const position=(r:Item['rect']):CSSProperties=>({left:r[0]+'%',top:r[1]+'%',width:r[2]+'%',height:r[3]+'%'});
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const mask=(r:Item['rect'])=>`radial-gradient(ellipse ${r[2]*.76}% ${r[3]*.82}% at ${r[0]+r[2]/2}% ${r[1]+r[3]/2}%, #000 20%, #000e 48%, transparent 100%)`;

export function ImmersiveRoom({room}:{room:RoomScene}){
 const viewport=useRef<HTMLDivElement>(null);
 const menu=useRef<HTMLDialogElement>(null),detail=useRef<HTMLDialogElement>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const swiping=useRef<{x:number;y:number}|null>(null);
 const ignoreUntil=useRef(0),ready=useRef(false),fraction=useRef(.5);
 const [hot,setHot]=useState<string|null>(null);
 const [selected,setSelected]=useState<string|null>(null);
 const [menuOpen,setMenuOpen]=useState(false);
 const [swiped,setSwiped]=useState(false);
 const [canPan,setCanPan]=useState(false);
 const [intro,setIntro]=useState(true);
 const [filmMode,setFilmMode]=useState(false);
 const filmReturn=useRef<HTMLButtonElement>(null),filmBack=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(filmMode)filmBack.current?.focus()},[filmMode]);
 const active=selected??hot;
 const current=room.items.find(i=>i.id===active);
 const chosen=room.items.find(i=>i.id===selected);
 const key='mooka-room-position:'+room.id;
 useEffect(()=>{
  const v=viewport.current;if(!v)return;
  try{const stored=sessionStorage.getItem(key);if(stored!==null&&Number.isFinite(Number(stored)))fraction.current=clamp(Number(stored))}catch{}
  function align(){
   const el=viewport.current;if(!el)return;
   const range=Math.max(0,el.scrollWidth-el.clientWidth);
   setCanPan(range>5);
   if(range>5)el.scrollLeft=range*fraction.current;
   ready.current=true;
  }
  const frame=requestAnimationFrame(align);
  const observer=new ResizeObserver(align);observer.observe(v);
  const introTimer=setTimeout(()=>setIntro(false),4200);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();clearTimeout(introTimer);if(timer.current)clearTimeout(timer.current)};
 },[key]);
 function remember(){
  const v=viewport.current;if(!v||!ready.current)return;
  const range=v.scrollWidth-v.clientWidth;
  if(range>5){fraction.current=clamp(v.scrollLeft/range);try{sessionStorage.setItem(key,String(fraction.current))}catch{}}
 }
 function touchStart(e:TouchEvent<HTMLDivElement>){
  if(e.touches.length===1){swiping.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}
 }
 function touchMove(e:TouchEvent<HTMLDivElement>){
  const p=swiping.current,t=e.touches[0];if(!p||!t)return;
  if(Math.abs(t.clientX-p.x)>14||Math.abs(t.clientY-p.y)>14){
   setSwiped(true);setIntro(false);setHot(null);ignoreUntil.current=Date.now()+500;
  }
 }
 function touchEnd(){swiping.current=null}
 function clear(){if(!selected)setHot(null)}
 function highlight(id:string){if(!selected){setIntro(false);setHot(id)}}
 function openItem(id:string){
  if(selected||Date.now()<ignoreUntil.current)return;
  menu.current?.close();setMenuOpen(false);setIntro(false);setHot(id);setSelected(id);setFilmMode(false);
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v=viewport.current,item=room.items.find(i=>i.id===id);
  if(v&&item){const centre=(item.rect[0]+item.rect[2]/2)/100*v.scrollWidth;v.scrollTo({left:centre-v.clientWidth/2,behavior:reduced?'auto':'smooth'})}
  const delay=reduced?0:700;
  timer.current=setTimeout(()=>{detail.current?.showModal()},delay);
 }
 function closeItem(){if(timer.current)clearTimeout(timer.current);detail.current?.close();setSelected(null);setHot(null);setFilmMode(false)}
 function openMenu(){if(selected)closeItem();setIntro(false);setHot(null);menu.current?.showModal();setMenuOpen(true)}
 function closeMenu(){menu.current?.close();setMenuOpen(false)}
 return <main className="immersive-hq">
  <section className="immersive-hq__hero room-scene" aria-label={room.title+' — Mooka Boys'}>
   <div ref={viewport} className="room-window" onScroll={remember} onTouchStart={touchStart} onTouchMove={touchMove} onTouchEnd={touchEnd} onTouchCancel={()=>{touchEnd();setHot(null)}} aria-label="Explore the room. Swipe sideways on a phone.">
    <div className="room-stage">
     <picture className="room-master">
      <source media="(max-width:800px)" srcSet={room.mobile}/>
      <img data-intro-scene src={room.master} alt={room.alt} fetchPriority="high" draggable={false}/>
     </picture>
     {current&&<picture key={current.id} aria-hidden="true" className={'room-object-light'+(selected?' room-object-light--selected':'')} style={{maskImage:mask(current.rect),WebkitMaskImage:mask(current.rect)}}>
      <source media="(max-width:800px)" srcSet={room.mobile}/>
      <img src={room.master} alt="" draggable={false}/>
     </picture>}
     <nav className="room-targets" aria-label="Explore the equipment">
      {room.items.map(item=><button key={item.id} type="button" className={'room-object'+(active===item.id?' room-object--active':'')} style={position(item.rect)} aria-label={item.title} onPointerEnter={e=>{if(e.pointerType!=='touch')highlight(item.id)}} onPointerLeave={e=>{if(e.pointerType!=='touch')clear()}} onPointerDown={e=>{if(e.pointerType==='touch')highlight(item.id)}} onPointerCancel={()=>{setHot(null);ignoreUntil.current=Date.now()+400}} onFocus={()=>highlight(item.id)} onBlur={clear} onClick={()=>openItem(item.id)}><span>{item.label}</span></button>)}
     </nav>
    </div>
   </div>
   <button type="button" className="heritage-hamburger" aria-label="Open navigation" aria-expanded={menuOpen} aria-controls="room-menu" onClick={openMenu}>
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 9h22M5 16h22M5 23h22"/></svg>
   </button>
   <div className="heritage-bottom room-bottom"><div><p>{room.eyebrow}</p><h1>{room.title}</h1></div></div>
   {canPan&&!swiped&&<div className="room-hint" aria-hidden="true">
    {canPan&&!swiped&&<svg className={intro?'room-hand room-hand--animate':'room-hand'} width="64" height="38" viewBox="0 0 64 38" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round"><path d="M9 9H55M9 9l5-5M9 9l5 5M55 9l-5-5M55 9l-5 5"/><g><path d="M27 23V12a2.5 2.5 0 0 1 5 0v9l2-1a2.7 2.7 0 0 1 4 1l2-1a2.7 2.7 0 0 1 4 2v6c0 4-2 7-4 9H29l-7-10a2.4 2.4 0 0 1 3-3l2 2"/></g></svg>}
    <span>SWIPE TO EXPLORE</span>
   </div>}
  </section>
  <dialog ref={menu} id="room-menu" className="heritage-menu" aria-labelledby="room-menu-title" onClose={()=>setMenuOpen(false)} onClick={e=>{if(e.target===e.currentTarget)closeMenu()}}>
   <div className="heritage-menu-content">
    <button className="heritage-menu-close" type="button" aria-label="Close navigation" onClick={closeMenu}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 8l16 16M24 8L8 24"/></svg></button>
    <p className="heritage-menu-eyebrow">{room.eyebrow}</p><h2 id="room-menu-title">EXPLORE</h2>
    <nav className="heritage-menu-group" aria-label="Room exhibits"><p>IN THIS ROOM</p>{room.items.map(item=><button key={item.id} type="button" onClick={()=>openItem(item.id)}>{item.title}</button>)}</nav>
    <nav className="heritage-menu-group" aria-label="Destinations"><p>THE COMPOUND</p>{destinations.filter(d=>d.href!=='/'+room.id).map(d=><Link key={d.href} href={d.href} onClick={closeMenu}>{d.label}</Link>)}</nav>
   </div>
  </dialog>
  <dialog ref={detail} className={"heritage-dialog room-inspection"+(chosen?.machine?" room-inspection--machine":"")+(filmMode?" room-inspection--film":"")} aria-labelledby="room-detail-title" onClose={()=>{setSelected(null);setHot(null);setFilmMode(false)}} onCancel={e=>{if(filmMode){e.preventDefault();setFilmMode(false);requestAnimationFrame(()=>filmReturn.current?.focus())}}} onClick={e=>{if(e.target===e.currentTarget)closeItem()}}>
   <div className="heritage-dialog-inner room-inspection-inner">
    <button className="heritage-close" type="button" aria-label="Close details" onClick={closeItem}>×</button>
    {chosen?.machine?<MachineInspection key={chosen.machine.model} machine={chosen.machine} roomImage={room.master} crop={chosen.rect} onClose={closeItem}/>:chosen&&filmMode&&chosen.film?<div className="room-film">
     <div className="room-film-frame">
      {chosen.film.src?<video key={chosen.film.src} src={chosen.film.src} poster={chosen.film.poster} controls playsInline preload="metadata">{chosen.film.captions&&<track kind="captions" src={chosen.film.captions} srcLang="en" label="English"/>}</video>:<div className="room-film-unavailable"><span>WORKSHOP FILM / PREVIEW</span><p>Coming soon</p></div>}
     </div>
     <div className="room-film-caption"><div><small>FROM THE WORKBENCH</small><h2 id="room-detail-title">{chosen.film.title}</h2></div><button ref={filmBack} type="button" onClick={()=>{setFilmMode(false);requestAnimationFrame(()=>filmReturn.current?.focus())}}>EQUIPMENT</button></div>
    </div>:chosen&&<><div className="room-inspection-photo" role="img" aria-label={chosen.title+" — detail of the showroom artwork"} style={{backgroundImage:"url("+room.master+")",backgroundSize:(10000/chosen.rect[2])+"% "+(10000/chosen.rect[3])+"%",backgroundPosition:(chosen.rect[0]/(100-chosen.rect[2])*100)+"% "+(chosen.rect[1]/(100-chosen.rect[3])*100)+"%",aspectRatio:((chosen.rect[2]/chosen.rect[3])*16/9)}}/>
    <div className="room-inspection-plate"><small>{room.title} / {chosen.label}</small><h2 id="room-detail-title">{chosen.title}</h2><p>{chosen.description}</p>{chosen.action&&<a className="heritage-cta" href={chosen.action.href} target="_blank" rel="noopener noreferrer">{chosen.action.label}</a>}{chosen.film&&<button ref={filmReturn} type="button" className="room-film-link" onClick={()=>setFilmMode(true)}>{chosen.film.src?'WATCH FROM THE WORKBENCH':'VIEW FILM PREVIEW'}</button>}<button className="room-inspection-return" type="button" onClick={closeItem}>RETURN TO THE ROOM</button></div></>}
   </div>
  </dialog>
  <style jsx global>{`
   .room-scene{height:100dvh;min-height:100dvh;background:#160e09}
   .room-window{position:absolute;inset:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x;-webkit-overflow-scrolling:touch}
   .room-window::-webkit-scrollbar{display:none}
   .room-stage{position:relative;isolation:isolate;width:max(100%,177.77778dvh);height:max(100dvh,56.25vw);top:calc((100dvh - max(100dvh,56.25vw))/2)}
   .room-master,.room-object-light{display:block;position:absolute;inset:0;pointer-events:none}
   .room-master img,.room-object-light img{width:100%;height:100%;object-fit:fill;display:block;user-select:none}
   .room-object-light{z-index:1;mask-mode:alpha;animation:room-light .19s ease-out both}
   .room-object-light img{filter:brightness(1.72) saturate(1.07)}
   .room-object-light--selected img{filter:brightness(1.94) saturate(1.1)}
   @keyframes room-light{from{opacity:0}to{opacity:1}}
   .room-targets{position:absolute;inset:0;z-index:2;pointer-events:none}
   .room-object{position:absolute;display:block;pointer-events:auto;background:none;border:0;padding:0;cursor:pointer;touch-action:pan-x;-webkit-tap-highlight-color:transparent;overflow:visible}
   .room-object:focus-visible{outline:2px solid #ffe2a8;outline-offset:3px}
   .room-object span{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);padding:0 0 6px;pointer-events:none;white-space:nowrap;color:#fff3df;font:600 10px/1.2 Arial,sans-serif;letter-spacing:.15em;text-shadow:0 1px 5px #000,0 0 10px #000,0 0 18px #000;opacity:0;transition:opacity .18s}
   .room-object--active{z-index:3}
   .room-object--active span,.room-object:focus-visible span{opacity:1}
   .room-object b{color:#ffcf8e;font-weight:400}
   .room-hint{position:absolute;z-index:8;bottom:calc(24px + env(safe-area-inset-bottom));left:24px;right:24px;display:flex;align-items:center;flex-direction:column;gap:8px;text-align:center;color:#fff4df;text-shadow:0 2px 8px #000,0 0 15px #000;font:500 10px/1.4 Arial,sans-serif;letter-spacing:.16em;pointer-events:none}
   .room-hand{display:block;width:36px;height:22px;filter:drop-shadow(0 2px 4px #000b)}
   .room-hand--animate g{animation:room-hand-swipe 1.6s ease-in-out infinite}
   @keyframes room-hand-swipe{0%,100%{transform:translateX(0)}25%{transform:translateX(-12px)}75%{transform:translateX(12px)}}
   .room-bottom{pointer-events:none}
   @media(max-width:800px) and (orientation:portrait){
    .room-bottom{bottom:calc(92px + env(safe-area-inset-bottom));left:20px}
    .room-bottom h1{font-size:clamp(22px,6vw,30px)}
    .room-hint{font-size:9px;letter-spacing:.13em}
    .room-object span{font-size:11px}
    .room-object-light img{filter:brightness(1.9) saturate(1.08)}
    .room-object-light--selected img{filter:brightness(2.12) saturate(1.08)}
   }
   .room-inspection{position:fixed;inset:auto 24px 24px auto;margin:0;width:min(740px,calc(100vw - 48px));max-height:72dvh;background:#191613f5;border:1px solid #726354;border-radius:2px;box-shadow:0 16px 60px #000a;animation:room-inspect-in .48s cubic-bezier(.22,.65,.22,1) both}
   .room-inspection::backdrop{background:linear-gradient(120deg,transparent 20%,#08060460);backdrop-filter:none}
   .room-inspection-inner{padding:0;display:grid;grid-template-columns:1fr 1fr;align-items:stretch;gap:0}
   .room-inspection-photo{min-width:0;align-self:center;background-repeat:no-repeat;background-color:#120e0b}
   .room-inspection-plate{padding:44px 24px 20px;display:flex;flex-direction:column;gap:14px;background:linear-gradient(145deg,#302b24,#191613 52%);border-left:1px solid #726354}
   .room-inspection-plate small{color:#bcaa93;font-size:10px;letter-spacing:.15em}
   .room-inspection-plate h2{font-family:'Circe Rounded Light','Avenir Next','Helvetica Neue',Arial,sans-serif;letter-spacing:.09em;line-height:1.18;font-size:clamp(23px,3vw,34px);color:#e8dfcf;text-transform:uppercase}
   .room-inspection-plate p{font-size:13px;color:#d2c5b5;line-height:1.6}
   .room-inspection-plate .heritage-cta{border:0;border-bottom:1px solid #8a775e;border-radius:0;background:none;padding:8px 0}
   .room-inspection-return{color:#e8dfcf;background:none;border:0;border-top:1px solid #8a775e60;text-align:left;padding:12px 0;min-height:44px;font-size:10px;letter-spacing:.13em;cursor:pointer}
   .room-inspection .heritage-close{z-index:2;background:#171310d9;border:1px solid #726354}
   @keyframes room-inspect-in{from{opacity:0;transform:translate(20px,14px)}to{opacity:1;transform:translate(0,0)}}
   @media(max-width:800px){.room-inspection{inset:auto 6px 0;margin:0;width:auto;max-width:none;max-height:66dvh}.room-inspection-inner{display:flex;flex-direction:column;align-items:stretch}.room-inspection-photo{width:min(100%,360px);max-height:26dvh;align-self:center}.room-inspection-plate{padding:16px 18px calc(12px + env(safe-area-inset-bottom));border-left:0;border-top:1px solid #726354;gap:10px}.room-inspection-plate h2{font-size:23px}}
   .room-film-link{min-height:44px;background:none;color:#e8dfcf;border:0;border-bottom:1px solid #8a775e;text-align:left;padding:8px 0;font-size:11px;letter-spacing:.13em;cursor:pointer;display:flex;justify-content:space-between;align-items:center}
   .room-inspection--film{inset:0;margin:auto;width:min(1080px,calc(100vw - 32px));max-height:85dvh;background:#0c0b0a}
   .room-inspection--film .room-inspection-inner{display:block}
   .room-film-frame{aspect-ratio:16/9;max-height:66dvh;background:#090807;display:grid;place-items:center;overflow:hidden}
   .room-film-frame video{display:block;width:100%;height:100%;max-height:66dvh;object-fit:contain}
   .room-film-unavailable{padding:24px;text-align:center;color:#e8dfcf}
   .room-film-unavailable span,.room-film-caption small{font-size:10px;letter-spacing:.17em;color:#b9a58d}
   .room-film-unavailable p{font-size:15px;color:#e8dfcf;margin:12px 0 0}
   .room-film-caption{padding:15px 20px;display:flex;justify-content:space-between;align-items:center;gap:20px;border-top:1px solid #5f5142}
   .room-film-caption h2{font-family:'Circe Rounded Light','Avenir Next',Arial,sans-serif;font-size:clamp(19px,2.6vw,28px);font-weight:300;letter-spacing:.09em;line-height:1.2;margin:5px 0;color:#e8dfcf}
   .room-film-caption button{min-height:44px;flex-shrink:0;color:#e8dfcf;background:none;border:0;border-bottom:1px solid #8a775e;font-size:10px;letter-spacing:.10em;cursor:pointer}
   @media(max-width:800px){.room-inspection--film{inset:0 6px;margin:auto;width:auto;max-height:82dvh}.room-film-caption{padding:12px;gap:8px}.room-film-caption button{font-size:9px}}
   @media(prefers-reduced-motion:reduce){.room-object-light,.room-hand--animate g,.room-inspection{animation:none}}
  `}</style>
 </main>
}

export function WorkshopScene(){return <ImmersiveRoom room={workshop}/>}
