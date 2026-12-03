'use client';

import Link from 'next/link';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {CSSProperties,MouseEvent,PointerEvent,FocusEvent} from 'react';
import {useRouter} from 'next/navigation';
import './heritage-showroom.css';
import {AndamookaWeather} from './AndamookaWeather';
import {PublishedWhiteboard} from './PublishedWhiteboard';
import type {PublishedBoard} from '../lib/published-board';

const W=14999,H=8447;
const localHour=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Adelaide',hour:'2-digit',hourCycle:'h23'});
function isLocalNight(now:Date){const hour=Number(localHour.format(now));return hour>=20||hour<6}
function nightOverride(){
 // Explicit state test is available only on non-production preview deployments.
 const host=window.location.hostname;
 if(!host.endsWith('.vercel.app')||host==='mookaboyshq.vercel.app'||host==='mookaboyshq-leemike.vercel.app'||host==='mookaboyshq-git-main-leemike.vercel.app')return null;
 if(process.env.NEXT_PUBLIC_VERCEL_ENV!=='preview')return null;
 const mode=new URLSearchParams(window.location.search).get('scene');return mode==='night'?true:mode==='day'?false:null;
}
// Invisible building targets on the locked photograph.
const destinations=[
 {id:'workshop',label:'ENTER WORKSHOP',url:'/workshop',rect:[0,700,1780,1200]},
 {id:'hq',label:'ENTER HQ',url:'/hq',rect:[1780,800,1950,1105]},
 {id:'shed',label:'ENTER THE SHED',url:'/shed',rect:[3730,810,1726,1335]},
 {id:'opal-sales',label:'EXPLORE OPAL SHOWROOM',url:'/opal-sales',rect:[0,1900,2020,1172]},
 {id:'fire-pit',label:'VISIT THE FIRE PIT',url:'/fire-pit',rect:[2210,2150,2200,710]},
] as const;
type Destination=typeof destinations[number]['id'];
type Sign=Exclude<Destination,'fire-pit'>;
const coords=(r:readonly number[])=>({left:r[0]/5456*100+'%',top:r[1]/3072*100+'%',width:r[2]/5456*100+'%',height:r[3]/3072*100+'%'});

// Measured from the existing, approved photograph; no replacement lettering.
// Fractions in master-image coordinates, including a few pixels of breathing room.
const signBounds:Record<Sign,readonly [number,number,number,number]>={
 workshop:[.124,.318,.097,.066],
 hq:[.491,.327,.036,.059],
 shed:[.807,.365,.05,.051],
 'opal-sales':[.053,.645,.07,.05],
};
const signIds=Object.keys(signBounds) as Sign[];
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const a=clamp(v);return a*a*(3-2*a)};

// Reuse the photographic pixels of the lit letters at native source resolution.
// Alpha follows only the bright amber cores; darker timber, metal and sky remain
// untouched. No synthetic letters, whole-building spotlight, or regeneration.
function letteringLayers(img:HTMLImageElement):Partial<Record<Sign,string>>{
 const layers:Partial<Record<Sign,string>>={};
 for(const id of signIds){
  const [x,y,w,h]=signBounds[id],iw=img.naturalWidth,ih=img.naturalHeight;
  const left=Math.round(x*iw),top=Math.round(y*ih),width=Math.max(1,Math.round(w*iw)),height=Math.max(1,Math.round(h*ih));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)continue;
  ctx.drawImage(img,left,top,width,height,0,0,width,height);
  const pixels=ctx.getImageData(0,0,width,height);
  for(let i=0;i<pixels.data.length;i+=4){
   const r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
   const mask=smooth((r-190)/48)*smooth((g-128)/74)*smooth((r-b-22)/48);
   pixels.data[i]=255;
   pixels.data[i+1]=Math.min(255,g+(255-g)*.74);
   pixels.data[i+2]=Math.min(255,b+(255-b)*.50);
   pixels.data[i+3]=Math.round(255*mask);
  }
  ctx.putImageData(pixels,0,0);layers[id]=canvas.toDataURL('image/png');
 }
 return layers;
}

// Existing fixtures in the locked master, registered against the 1648 x 928
// reference. Capsules constrain enhancement to the actual tubes and bulbs;
// no exposure change to the buildings, ground or sunset.
type Lamp=readonly [number,number,number,number,number];
const lamps:Record<Sign,readonly Lamp[]>={
 workshop:[
  [47,323,47,325,10],
  [102,368,139,371,9],[184,356,225,360,9],
  [293,374,331,378,9],[355,385,380,388,8],
  [399,395,431,399,9],[499,404,499,409,10]
 ],
 hq:[
  [545,397,1130,413,19],
  [555,417,555,430,12],[623,392,623,401,11],
  [642,446,646,451,11],[694,428,698,432,12],
  [950,430,954,433,12],[959,469,963,474,10],
  [1059,431,1063,442,12]
 ],
 shed:[
  [1270,410,1321,404,10],[1344,407,1381,403,9],
  [1400,402,1446,398,9],[1450,393,1510,391,10],
  [1530,383,1568,378,9],[1577,373,1585,374,9]
 ],
 'opal-sales':[
  [338,754,338,763,13],[414,807,414,815,13],
  [493,844,493,853,12]
 ]
};
const lampBoxes:Record<Sign,readonly [number,number,number,number]>={
 workshop:[25,300,495,130],hq:[520,365,635,135],
 shed:[1240,350,370,85],'opal-sales':[310,720,215,173]
};
const lampBoxStyle=(r:readonly number[])=>({
 left:r[0]/1648*100+'%',top:r[1]/928*100+'%',
 width:r[2]/1648*100+'%',height:r[3]/928*100+'%'
});
function fixtureLayers(img:HTMLImageElement):Partial<Record<Sign,string>>{
 const layers:Partial<Record<Sign,string>>={};
 const iw=img.naturalWidth,ih=img.naturalHeight;
 for(const id of signIds){
  const [x,y,w,h]=lampBoxes[id],sx=iw/1648,sy=ih/928;
  const left=Math.round(x*sx),top=Math.round(y*sy),width=Math.max(1,Math.round(w*sx)),height=Math.max(1,Math.round(h*sy));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)continue;
  ctx.drawImage(img,left,top,width,height,0,0,width,height);
  const rgba=ctx.getImageData(0,0,width,height),mask=new Float32Array(width*height);
  for(const [ax,ay,bx,by,radius] of lamps[id]){
   const dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;
   const x0=Math.max(0,Math.floor((Math.min(ax,bx)-radius)*sx-left));
   const x1=Math.min(width-1,Math.ceil((Math.max(ax,bx)+radius)*sx-left));
   const y0=Math.max(0,Math.floor((Math.min(ay,by)-radius)*sy-top));
   const y1=Math.min(height-1,Math.ceil((Math.max(ay,by)+radius)*sy-top));
   for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
    const u=(left+px+.5)/sx,v=(top+py+.5)/sy;
    const t=len?clamp(((u-ax)*dx+(v-ay)*dy)/len):0;
    const dist=Math.hypot(u-ax-t*dx,v-ay-t*dy);
    const i=py*width+px;
    mask[i]=Math.max(mask[i],smooth(1-dist/radius));
   }
  }
  for(let i=0;i<mask.length;i++){
   const p=i*4,r=rgba.data[p],g=rgba.data[p+1],b=rgba.data[p+2];
   // Reject shaded surfaces and retain bright warm/neutral lamp pixels only.
   const lamp=Math.min(1,mask[i]*1.6)*smooth((r-180)/55)*smooth((g-115)/95);
   rgba.data[p]=255;
   rgba.data[p+1]=Math.round(g+(255-g)*.70);
   rgba.data[p+2]=Math.round(b+(255-b)*.58);
   rgba.data[p+3]=Math.round(255*lamp);
  }
  ctx.putImageData(rgba,0,0);layers[id]=canvas.toDataURL('image/png');
 }
 return layers;
}

// Feathered exposure lift uses the same locked photograph, confined to the
// existing open interiors and stairwell. It supplements the fixture bloom,
// which on its own is too small to read on a phone.
const interiorMasks:Record<Sign,{clipPath:string;maskImage:string}>={
 workshop:{clipPath:'polygon(5.1% 35.6%,29.6% 41.8%,29.6% 59.4%,5.5% 62.0%)',maskImage:'radial-gradient(ellipse 15% 19% at 17.1% 49.2%,black 26%,#000e 52%,transparent 100%)'},
 hq:{clipPath:'polygon(32% 42%,40% 40.5%,66.6% 40.8%,65.7% 58.2%,64.7% 61.5%,32.4% 61.5%)',maskImage:'radial-gradient(ellipse 22% 17% at 49.6% 50.4%,black 39%,#000e 63%,transparent 100%)'},
 shed:{clipPath:'polygon(72.7% 43.8%,96.5% 40.2%,96.5% 64.2%,74.5% 63.8%)',maskImage:'radial-gradient(ellipse 16% 18% at 85.2% 51.8%,black 30%,#000e 60%,transparent 100%)'},
 'opal-sales':{clipPath:'polygon(7.5% 76.7%,18.6% 76%,36.2% 91.7%,21.6% 96.1%,16.1% 95.5%)',maskImage:'radial-gradient(ellipse 19% 12% at 22% 86%,black 33%,#000e 62%,transparent 100%)'}
};

function targetOf(node:EventTarget|null):Destination|null{
 if(!(node instanceof Element))return null;
 const a=node.closest<HTMLAnchorElement>('a[href]');if(!a)return null;
 const direct=a.dataset.hqTarget;if(direct&&destinations.some(d=>d.id===direct))return direct as Destination;
 const href=a.getAttribute('href');return destinations.find(d=>d.url===href)?.id??null;
}

export function InteractiveHQ({board}: {board?: PublishedBoard | null} = {}){
 const router=useRouter();
 const hero=useRef<HTMLElement>(null),photo=useRef<HTMLImageElement>(null);
 const viewport=useRef<HTMLDivElement>(null),menu=useRef<HTMLDialogElement>(null);
 const wasMobile=useRef(false);
 const [night,setNight]=useState(false);
 const nightRef=useRef(false);
 const [menuOpen,setMenuOpen]=useState(false);
 const [invite,setInvite]=useState(true);
 const [swiped,setSwiped]=useState(false);
 const gesture=useRef<{id:Destination|null;pointer:number;x:number;y:number;scroll:number;moved:boolean}|null>(null);
 const suppressClick=useRef(false);
 const entranceTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const entering=useRef(false);
 const touchNavigation=useRef<{id:Destination;at:number}|null>(null);
 function openMenu(){if(entering.current)return;setInvite(false);setHovered(null);menu.current?.showModal();setMenuOpen(true)}
 function closeMenu(){menu.current?.close();setMenuOpen(false)}

 const source=useRef('');
 const [placement,setPlacement]=useState<CSSProperties|null>(null);
 const [layers,setLayers]=useState<Partial<Record<Sign,string>>>({});
 const [fixtureGlow,setFixtureGlow]=useState<Partial<Record<Sign,string>>>({});
 const [hovered,setHovered]=useState<Destination|null>(null);
 const [selected,setSelected]=useState<Destination|null>(null);
 const align=useCallback(()=>{
  if(!hero.current)return;
  const r=hero.current.getBoundingClientRect();
  // Both masters share the original compound's coordinate space, preserving mobile scroll position.
  const scale=Math.max(r.width/W,r.height/H),width=W*scale,height=H*scale;
  const mobile=window.matchMedia('(max-width:800px) and (orientation:portrait)').matches;
  setPlacement({position:mobile?'relative':'absolute',left:mobile?0:(r.width-width)*.5,top:mobile?(r.height-height)*.5:0,width,height});
 },[]);
 const loaded=useCallback(()=>{
  align();const img=photo.current;if(!img?.naturalWidth||source.current===img.currentSrc)return;
  try{setLayers(letteringLayers(img));setFixtureGlow(fixtureLayers(img));source.current=img.currentSrc}catch(e){console.warn('Sign illumination unavailable',e)}
 },[align]);
 useEffect(()=>{
  let disposed=false,request=0,pending:boolean|null=null;
  const update=()=>{
   const next=nightOverride()??isLocalNight(new Date());
   if(next===nightRef.current){if(pending!==null){request++;pending=null}return}if(pending===next)return;pending=next;const seq=++request;
   const small=window.matchMedia('(max-width:800px)').matches;
   const img=new Image();img.src=next?(small?'/assets/hq-night-1920.webp':'/assets/hq-night-3584.webp'):(small?'/assets/hq-master-1920.webp':'/assets/hq-master-3840.webp');
   const apply=()=>{if(disposed||seq!==request)return;pending=null;if(entering.current)return;nightRef.current=next;source.current='';setLayers({});setFixtureGlow({});setNight(next)};
   if(img.complete&&img.naturalWidth)apply();else{img.onload=apply;img.onerror=()=>{if(seq===request)pending=null}}
  };
  update();const interval=setInterval(update,1000);
  document.addEventListener('visibilitychange',update);window.addEventListener('pageshow',update);
  return()=>{disposed=true;clearInterval(interval);document.removeEventListener('visibilitychange',update);window.removeEventListener('pageshow',update)};
 },[]);
 useEffect(()=>{
  loaded();
  const ob=hero.current?new ResizeObserver(align):null;
  if(hero.current)ob?.observe(hero.current);
  window.addEventListener('resize',align);
  return()=>{ob?.disconnect();window.removeEventListener('resize',align);if(entranceTimer.current!==null)clearTimeout(entranceTimer.current);entranceTimer.current=null;entering.current=false;};
 },[align,loaded]);
 useEffect(()=>{
  const v=viewport.current;
  if(!v||!placement)return;
  const mobile=window.matchMedia('(max-width:800px) and (orientation:portrait)').matches;
  if(mobile&&!wasMobile.current)v.scrollLeft=Math.max(0,(v.scrollWidth-v.clientWidth)*.515);
  if(!mobile&&wasMobile.current)v.scrollLeft=0;
  wasMobile.current=mobile;
 },[placement]);
 function over(e:PointerEvent<HTMLElement>){if(!entering.current&&e.pointerType==='mouse'&&window.matchMedia('(hover:hover) and (pointer:fine)').matches){const id=targetOf(e.target);if(id)setInvite(false);setHovered(id)}}
 function out(e:PointerEvent<HTMLElement>){if(!entering.current&&e.pointerType==='mouse'&&window.matchMedia('(hover:hover) and (pointer:fine)').matches)setHovered(targetOf(e.relatedTarget))}
 function focus(e:FocusEvent<HTMLElement>){if(!entering.current&&e.target instanceof HTMLElement&&e.target.matches(':focus-visible')){const id=targetOf(e.target);if(id)setInvite(false);setHovered(id)}}
 function blur(e:FocusEvent<HTMLElement>){if(!entering.current)setHovered(targetOf(e.relatedTarget))}
 // A stationary tap commits navigation once, with a brief photographic
 // illumination beat. Native horizontal pan still cancels swipe gestures.
 function enter(id:Destination){
  const destination=destinations.find(d=>d.id===id);if(!destination)return;
  if(entering.current)return;
  entering.current=true;setInvite(false);setHovered(id);setSelected(id);
  const delay=id==='fire-pit'||window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:420;
  if(delay===0){router.push(destination.url);return}
  entranceTimer.current=setTimeout(()=>{entranceTimer.current=null;router.push(destination.url)},delay);
 }
 function pointerDown(e:PointerEvent<HTMLDivElement>){
  if(e.pointerType!=='touch'){suppressClick.current=false;touchNavigation.current=null;return}
  if(!e.isPrimary)return;
  suppressClick.current=false;touchNavigation.current=null;
  gesture.current={id:targetOf(e.target),pointer:e.pointerId,x:e.clientX,y:e.clientY,scroll:viewport.current?.scrollLeft??0,moved:false};
 }
 function pointerMove(e:PointerEvent<HTMLDivElement>){
  const g=gesture.current;if(!g||g.pointer!==e.pointerId)return;
  if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>14||Math.abs((viewport.current?.scrollLeft??0)-g.scroll)>8){g.moved=true;suppressClick.current=true;setSwiped(true)}
 }
 function pointerCancel(e:PointerEvent<HTMLDivElement>){
  if(gesture.current?.pointer!==e.pointerId)return;
  if(gesture.current.moved||Math.abs((viewport.current?.scrollLeft??0)-gesture.current.scroll)>8)setSwiped(true);
  gesture.current=null;suppressClick.current=true;
 }
 function pointerUp(e:PointerEvent<HTMLDivElement>){
  const g=gesture.current;if(!g||g.pointer!==e.pointerId)return;
  gesture.current=null;
  const moved=g.moved||Math.hypot(e.clientX-g.x,e.clientY-g.y)>14||Math.abs((viewport.current?.scrollLeft??0)-g.scroll)>8;
  if(moved){suppressClick.current=true;setSwiped(true);return}
  if(g.id&&targetOf(document.elementFromPoint(e.clientX,e.clientY))===g.id){
   touchNavigation.current={id:g.id,at:Date.now()};enter(g.id);
  }
 }
 function select(e:MouseEvent<HTMLAnchorElement>,id:Destination){
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  if(e.detail!==0&&(suppressClick.current||(touchNavigation.current?.id===id&&Date.now()-touchNavigation.current.at<1200))){e.preventDefault();suppressClick.current=false;return}
  // Both keyboard/mouse clicks and touch fallback call the same committed
  // entrance path; duplicate synthetic clicks cannot restart its timer.
  e.preventDefault();enter(id);
 }
 return <main className="immersive-hq" data-compound-state={night?'night':'day'}>
  <section className="immersive-hq__hero" ref={hero} aria-label="Mooka Boys compound, Andamooka" onPointerOver={over} onPointerOut={out} onFocus={focus} onBlur={blur}>
   <div className="hq-compound-window" ref={viewport} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerCancel} aria-label="Explore the compound. On a phone, swipe sideways to see the other buildings.">
    <div className="hq-compound-stage" style={placement??undefined}>
     <picture className="immersive-hq__photo">
      <source media="(max-width:800px)" srcSet={night?"/assets/hq-night-1920.webp":"/assets/hq-master-1920.webp"}/>
      <img ref={photo} data-intro-scene src={night?"/assets/hq-night-3584.webp":"/assets/hq-master-3840.webp"} alt={night?"Mooka Boys compound under the Andamooka night sky":"Mooka Boys' golden-hour Andamooka compound"} fetchPriority="high" onLoad={loaded}/>
     </picture>
     <nav className="immersive-hq__scene hq-compound-targets" aria-label="Explore the Mooka Boys buildings">
      {signIds.map(id=><picture key={'interior-'+id} aria-hidden="true" className={'hq-interior-lift'+(selected===id?' hq-interior-lift--selected':hovered===id?' hq-interior-lift--hover':'')} style={{clipPath:interiorMasks[id].clipPath,maskImage:interiorMasks[id].maskImage,WebkitMaskImage:interiorMasks[id].maskImage}}>
       <source media="(max-width:800px)" srcSet={night?"/assets/hq-night-1920.webp":"/assets/hq-master-1920.webp"}/>
       <img src={night?"/assets/hq-night-3584.webp":"/assets/hq-master-3840.webp"} alt="" draggable={false}/>
      </picture>)}
      {signIds.map((id,i)=>{
       const [x,y,w,h]=signBounds[id],src=layers[id];
       return src?<img key={id} src={src} alt="" aria-hidden="true" draggable={false} data-sign={id} className={invite?'hq-letter-invitation':''} style={{position:'absolute',left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%',objectFit:'fill',pointerEvents:'none',userSelect:'none',opacity:selected===id?1:hovered===id?1:0,animationDelay:(.45+i*.32)+'s',transition:selected===id?'opacity .14s ease-out, filter .14s ease-out':'opacity .24s ease, filter .24s ease',filter:selected===id?'drop-shadow(0 0 4px #fff2ae) drop-shadow(0 0 12px #ff9a35) drop-shadow(0 0 22px #ff7a2780)':hovered===id?'drop-shadow(0 0 4px #ffdf9e) drop-shadow(0 0 11px #ff982bc0)':'drop-shadow(0 0 7px #ffbe69d9)',zIndex:1}}/>:null;
      })}
      {signIds.map(id=>{
       const src=fixtureGlow[id],active=selected===id||hovered===id;
       return src?<img key={'fixtures-'+id} src={src} alt="" aria-hidden="true" draggable={false} data-fixtures={id} className={'hq-fixture-glow'+(selected===id?' hq-fixture-glow--selected':'')} style={{...lampBoxStyle(lampBoxes[id]),opacity:active?1:0}}/>:null;
      })}
      {destinations.map(dest=><Link key={dest.id} href={dest.url} prefetch={true} data-hq-target={dest.id} onClick={e=>select(e,dest.id)}
       className="immersive-hq__hotspot" style={{...coords(dest.rect),zIndex:2,cursor:'pointer'}}
       aria-label={dest.label}/>)}
      {board&&<PublishedWhiteboard board={board}/>} 
      <span className={'hq-fire-cue'+(hovered==='fire-pit'||selected==='fire-pit'?' hq-fire-cue--active':'')} aria-hidden="true">FIRE PIT</span>
     </nav>
    </div>
   </div>
   <button type="button" className="heritage-hamburger" aria-label="Open navigation" aria-expanded={menuOpen} aria-controls="hq-menu" onClick={openMenu}>
    <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round"><path d="M5 9h22M5 16h22M5 23h22"/></svg>
   </button>
   <AndamookaWeather/>
   <h1 className="immersive-hq__title immersive-hq__title--locked"><span className="immersive-hq__sr">Mooka Boys HQ</span><img src="/assets/hq-locked-title.webp" alt="" draggable={false}/></h1>
   <div className="hq-explore-hint"><span className="hq-hint-wide">CLICK A BUILDING OR THE FIRE PIT TO EXPLORE</span><span className={'hq-hint-phone'+(swiped?' hq-hint-phone--swiped':'')}><svg className="hq-swipe-hand" width="64" height="38" viewBox="0 0 64 38" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 9H55M9 9l5-5M9 9l5 5M55 9l-5-5M55 9l-5 5"/><g className="hq-swipe-finger"><path d="M27 23V12a2.5 2.5 0 0 1 5 0v9l2-1a2.7 2.7 0 0 1 4 1l2-1a2.7 2.7 0 0 1 4 2v6c0 4-2 7-4 9H29l-7-10a2.4 2.4 0 0 1 3-3l2 2"/></g></svg><span>SWIPE AROUND · TAP TO EXPLORE</span></span></div>
  </section>
  <dialog ref={menu} id="hq-menu" className="heritage-menu" aria-labelledby="hq-menu-title" onClose={()=>setMenuOpen(false)} onClick={e=>{if(e.target===e.currentTarget)closeMenu()}}>
   <div className="heritage-menu-content">
    <button className="heritage-menu-close" type="button" aria-label="Close navigation" onClick={closeMenu}><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round"><path d="M8 8l16 16M24 8L8 24"/></svg></button>
    <p className="heritage-menu-eyebrow">ANDAMOOKA / THE COMPOUND</p>
    <h2 id="hq-menu-title">EXPLORE</h2>
    <nav className="heritage-menu-group" aria-label="Destinations">
     {[{href:"/hq",label:"HQ"},{href:"/workshop",label:"Workshop"},{href:"/shed",label:"Shed"},{href:"/opal-sales",label:"Opal Showroom"},{href:"/fire-pit",label:"Fire Pit"}].map(d=><Link key={d.href} href={d.href} onClick={closeMenu}>{d.label}</Link>)}
    </nav>
   </div>
  </dialog>
  <style jsx global>{`
   .hq-compound-window{position:absolute;inset:0;overflow:hidden;z-index:0}
   .hq-compound-stage{position:absolute;isolation:isolate;width:max(100%,177.56dvh);height:max(100%,56.32vw);left:50%;top:0;transform:none}
   .hq-compound-stage:not([style]){translate:-50% 0}
   .hq-compound-stage .immersive-hq__photo{z-index:0}
   .hq-compound-stage .immersive-hq__photo img{object-fit:fill;object-position:center}
   .hq-compound-targets{inset:0}
   .hq-compound-targets a{-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;user-select:none;touch-action:manipulation}
   .hq-interior-lift{position:absolute;inset:0;z-index:0;pointer-events:none;opacity:0;display:block;transition:opacity .22s ease-out;mask-mode:alpha}
   .hq-interior-lift img{display:block;width:100%;height:100%;object-fit:fill;filter:brightness(1.62) saturate(1.06)}
   .hq-interior-lift--hover{opacity:.82}
   .hq-interior-lift--selected{opacity:1;transition-duration:.14s}
   .hq-interior-lift--selected img{filter:brightness(1.86) saturate(1.08)}
   .hq-fixture-glow{position:absolute;z-index:1;display:block;object-fit:fill;pointer-events:none;user-select:none;mix-blend-mode:screen;filter:drop-shadow(0 0 4px #fff1c4dd) drop-shadow(0 0 13px #ffac54cc);transition:opacity .27s ease,filter .22s ease}
   .hq-fixture-glow--selected{transition-duration:.14s;filter:drop-shadow(0 0 6px #ffedbd) drop-shadow(0 0 20px #ff9c43e0)}
   .hq-letter-invitation{animation:hq-welcome-letter 1.65s ease-in-out both}
   @keyframes hq-welcome-letter{0%,100%{opacity:0}35%,55%{opacity:1}}
   .hq-fire-cue{position:absolute;left:62.5%;top:66.5%;transform:translateX(-50%);z-index:3;color:#fff2dd;text-shadow:0 2px 8px #000,0 0 12px #000;font:500 clamp(10px,.8vw,13px)/1.4 Arial,sans-serif;letter-spacing:.18em;pointer-events:none;opacity:0;transition:opacity .2s}
   .hq-fire-cue--active{opacity:1}
   .hq-explore-hint{position:absolute;z-index:8;bottom:calc(24px + env(safe-area-inset-bottom));left:16px;right:16px;margin:0;color:#fff2dd;font:500 10px/1.5 Arial,sans-serif;letter-spacing:.17em;text-align:center;text-shadow:0 2px 8px #000,0 0 12px #000;pointer-events:none}
   .hq-hint-phone{display:none}
   .hq-compound-targets .immersive-hq__hotspot:focus-visible{background:transparent}
   @media(max-width:800px) and (orientation:portrait){
    .hq-compound-window{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x;-webkit-overflow-scrolling:touch}
    .hq-compound-window::-webkit-scrollbar{display:none}
    .hq-compound-stage:not([style]){position:relative;left:0;translate:none}
    .hq-compound-targets a{touch-action:pan-x}
    .hq-hint-wide{display:none}
    .hq-hint-phone{display:flex;flex-direction:column;align-items:center;gap:8px}.hq-swipe-hand{display:block;width:36px;height:22px;filter:drop-shadow(0 2px 4px #000a)}.hq-swipe-finger{animation:hq-swipe-gesture 1.8s ease-in-out 4;transform-origin:center}.hq-hint-phone.hq-hint-phone--swiped{display:none}@keyframes hq-swipe-gesture{0%,100%{transform:translateX(0)}25%{transform:translateX(-12px)}75%{transform:translateX(12px)}}
    .hq-explore-hint{font-size:9px;letter-spacing:.12em}
    .hq-fire-cue{opacity:.9;font-size:10px}
    .hq-interior-lift img{filter:brightness(1.85) saturate(1.08)}
    .hq-interior-lift--hover{opacity:.95}
    .hq-interior-lift--selected img{filter:brightness(2.05) saturate(1.08)}
   }
   @media(prefers-reduced-motion:reduce){.hq-letter-invitation,.hq-swipe-finger{animation:none!important}.hq-interior-lift,.hq-fixture-glow{transition:none!important}}
`}</style>
 </main>;
}
