'use client';
import Link from 'next/link';
import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {useRouter} from 'next/navigation';
import './hq-interactions.css';

const destinations = [
  {id:'opal-sales', title:'OPAL SALES', nav:'OPAL', image:'/assets/opal-sales.webp'},
  {id:'workshop', title:'WORKSHOP', nav:'WORKSHOP', image:'/assets/workshop.webp'},
  {id:'shed', title:'SHED', nav:'SHED', image:'/assets/shed-temp.webp'},
  {id:'fire-pit', title:'FIRE PIT', nav:'FIRE PIT', image:'/assets/fire-pit.webp'},
] as const;

function clock():string {
  return new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Adelaide',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date()).toUpperCase();
}
function Icon({name}:{name:'search'|'bag'|'menu'|'close'|'location'|'sun'|'cloud'|'down'|'arrow'}){
  switch(name){
    case 'search':return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.5"/><path d="m15.7 15.7 5.2 5.2"/></svg>;
    case 'bag':return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>;
    case 'menu':return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>;
    case 'close':return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg>;
    case 'location':return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-7.1 7-12a7 7 0 0 0-14 0c0 4.9 7 12 7 12Z"/><circle cx="12" cy="10" r="2.1"/></svg>;
    case 'sun':return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M19.8 4.2l-2.1 2.1M6.3 17.7l-2.1 2.1"/></svg>;
    case 'cloud':return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 19h11a4 4 0 0 0 .2-8A6.5 6.5 0 0 0 5 11a4 4 0 0 0 2 8Z"/></svg>;
    case 'down':return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7.7 10 4.3 4.4 4.3-4.4"/></svg>;
    case 'arrow':return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>;
  }
}

// Coordinates are in the untouched 1920 × 1081 hero, never viewport percentages.
const places = [
  {id:'workshop', label:'ENTER WORKSHOP', href:'/workshop', points:'0,270 310,290 615,447 615,668 0,703', light:'ellipse 7% 6% at 17% 35%'},
  {id:'hq', label:'EXPLORE HQ', href:'#explore', points:'617,445 975,325 1320,445 1260,674 620,674', light:'ellipse 3% 5% at 51% 35.5%'},
  {id:'shed', label:'STEP INTO THE SHED', href:'/shed', points:'1395,466 1600,346 1920,375 1920,710 1395,682', light:'ellipse 4% 5% at 84% 38%'},
  {id:'opal', label:'GO UNDERGROUND', href:'/opal-sales', points:'72,685 245,685 245,796 710,990 318,1038 95,852', light:'ellipse 8% 12% at 25% 87%'},
  {id:'fire', label:'JOIN THE FIRE PIT', href:'/fire-pit', points:'1020,730 1250,720 1405,875 1300,919 1005,888', light:'ellipse 7% 10% at 62% 74%'}
] as const;
type Place = typeof places[number];

function HeroPhoto({className}:{className?:string}) {
  return <picture className={className}><source media="(max-width:800px)" srcSet="/assets/hq-dusk-1920.webp"/><img src="/assets/hq-dusk-3840.webp" alt="" fetchPriority="high"/></picture>;
}

export function HQHome(){
  const router=useRouter();
  const [now,setNow]=useState<string>('');
  const [temperature,setTemperature]=useState<number|null>(null);
  const [weatherCode,setWeatherCode]=useState<number|null>(null);
  const [active,setActive]=useState<string|null>(null);
  const [cursor,setCursor]=useState<{label:string,x:number,y:number}|null>(null);
  const exploreRef=useRef<HTMLDetailsElement>(null);
  const timerRef=useRef<ReturnType<typeof setTimeout>|null>(null);
  const pendingRef=useRef(false);
  useEffect(()=>()=>{if(timerRef.current)clearTimeout(timerRef.current)},[]);
  useEffect(()=>{
    const update=()=>setNow(clock()); update(); const timer=window.setInterval(update,30000);return()=>window.clearInterval(timer);
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){try {const response=await fetch('/api/weather',{signal:controller.signal});if(!response.ok)return;const data=await response.json();setTemperature(data.temperature);setWeatherCode(data.code);}catch{}}
    load(); const timer=window.setInterval(load,600000); return()=>{controller.abort();window.clearInterval(timer)};
  },[]);
  function activate(e:MouseEvent, place:Place) {
    // Preserve native open-in-new-tab/window and copy-link behaviour.
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(pendingRef.current)return;
    pendingRef.current=true;
    setCursor(null);setActive(place.id);
    const go=()=>{
      pendingRef.current=false;
      if(place.id==='hq'){
        setActive(null);
        if(exploreRef.current){exploreRef.current.open=true;exploreRef.current.querySelector('a')?.focus();}
      }else router.push(place.href);
    };
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)go();
    else timerRef.current=setTimeout(go,360);
  }
  const activePlace=places.find(p=>p.id===active);
  return <main className="home">
    <section className="hero hq-hero" aria-label="Mooka Boys HQ in Andamooka">
      <div className="hq-scene">
        <HeroPhoto className="hq-photo"/>
        <div aria-hidden="true" className="hq-light" data-active={!!active} style={{maskImage:activePlace?`radial-gradient(${activePlace.light}, #000 15%, transparent 100%)`:undefined}}><HeroPhoto/></div>
        <svg className="hq-map" viewBox="0 0 1920 1081" aria-label="Explore the compound">
          {places.map(place=><a key={place.id} href={place.href} aria-label={place.label} className="hq-hotspot" tabIndex={-1}
            onClick={e=>activate(e,place)}
            onPointerMove={e=>{if(e.pointerType==='mouse'&&!pendingRef.current)setCursor({label:place.label,x:Math.min(e.clientX+18,window.innerWidth-230),y:Math.min(e.clientY+20,window.innerHeight-54)})}}
            onPointerLeave={()=>setCursor(null)}>
            <polygon points={place.points}/>
          </a>)}
        </svg>
      </div>
      <details ref={exploreRef} className="hq-explore" id="explore" onToggle={()=>setCursor(null)} onKeyDown={e=>{if(e.key==='Escape'&&exploreRef.current){exploreRef.current.open=false;exploreRef.current.querySelector('summary')?.focus();}}}>
        <summary>EXPLORE <span aria-hidden="true">+</span></summary>
        <nav aria-label="Explore HQ">{destinations.map(d=><Link href={'/'+d.id} key={d.id} onClick={e=>activate(e,places.find(p=>p.href==='/'+d.id)!)}>{d.title}</Link>)}</nav>
      </details>
      <h1 className="hero__title"><span className="sr-only">Mooka Boys HQ</span><img className="hero__title-desktop" src="/assets/headline-desktop.png" alt=""/><img className="hero__title-mobile" src="/assets/headline-mobile.png" alt=""/></h1>
      <div className="hero__location"><Icon name="location"/><span>ANDAMOOKA, SA</span></div>
      <div className="weather" aria-label="Local time and weather in Andamooka">
        <div className="weather__line"><span className="weather__icon"><Icon name={weatherCode!==null&&weatherCode>=3?'cloud':'sun'}/></span><time suppressHydrationWarning>{now||'--:--'}</time><span className="weather__separator"/><span>{temperature===null?'--°C':`${Math.round(temperature)}°C`}</span></div>
        <div className="weather__place"><Icon name="location"/><span>ANDAMOOKA, SA</span></div>
      </div>

      <span className="sr-only" role="status">{activePlace?activePlace.label:''}</span>
      {cursor&&<span className="hq-cursor" aria-hidden="true" style={{left:cursor.x,top:cursor.y}}>{cursor.label}</span>}
    </section>
  </main>;
}
