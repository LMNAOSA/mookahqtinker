'use client';
import {useEffect,useState} from 'react';

type Weather={temperature:number;condition:string;icon:'sun'|'cloud'|'partly'|'rain'|'storm'|'fog'|'snow';source:string;modelTime:string;day:boolean};
const clock=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Adelaide',hour:'numeric',minute:'2-digit',hour12:true});
function WeatherIcon({weather}:{weather:Weather}){
 const sun=<><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></>;
 const moon=<path d="M20.7 14.2A9 9 0 0 1 9.8 3.3 9 9 0 1 0 20.7 14.2Z"/>;
 const cloud=<path d="M5 17a4 4 0 0 1-.3-8 6 6 0 0 1 11.1-1.6A4.8 4.8 0 1 1 18 17H5Z"/>;
 return <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {weather.icon==='sun'?(weather.day?sun:moon):weather.icon==='partly'?<><path d="M3 8h2m3-5v2M2 3l2 2m9-2-1 2M4 11a4.5 4.5 0 0 1 9-1"/><path d="M8 19a3.5 3.5 0 1 1 0-7 5 5 0 0 1 9.5-.9A4 4 0 1 1 19 19H8Z"/></>:weather.icon==='fog'?<><path d="M4 9a4 4 0 0 1 3.5-4A6 6 0 0 1 19 9"/><path d="M3 12h18M5 16h14M3 20h18"/></>:<>{cloud}{weather.icon==='rain'&&<path d="m8 19-1 3m6-3-1 3m6-3-1 3"/>}{weather.icon==='storm'&&<path d="m13 16-3 4h3l-1 3"/>}{weather.icon==='snow'&&<path d="M7 20h.01M12 22h.01M17 20h.01"/>}</>}
 </svg>
}
export function AndamookaWeather(){
 const [time,setTime]=useState('');
 const [weather,setWeather]=useState<Weather|null>(null);
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  const tick=()=>setTime(clock.format(new Date()).toUpperCase().replace(/\s+/g,' '));
  tick();const timer=setInterval(tick,1000);
  const controller=new AbortController();
  let disposed=false;
  const refresh=async()=>{try{
   const r=await fetch('/api/andamooka-weather',{signal:controller.signal});if(!r.ok)throw Error();
   const d=await r.json() as Weather;
   if(typeof d.temperature!=='number'||!Number.isFinite(d.temperature)||typeof d.condition!=='string'||!['MET Norway','Open-Meteo'].includes(d.source)||!Number.isFinite(Date.parse(d.modelTime)))throw Error();
   if(!disposed){setWeather(d);setUnavailable(false)}
  }catch{if(!disposed){setWeather(null);setUnavailable(true)}}};
  void refresh();const interval=setInterval(refresh,15*60*1000);
  const onVisible=()=>{if(document.visibilityState==='visible')tick()};
  document.addEventListener('visibilitychange',onVisible);
  return()=>{disposed=true;clearInterval(timer);clearInterval(interval);controller.abort();document.removeEventListener('visibilitychange',onVisible)};
 },[]);
 const sourceUrl=weather?.source==='Open-Meteo'?'https://open-meteo.com/':'https://www.met.no/en';
 return <aside className="hq-local-weather" aria-label="Andamooka local time and weather">
  <div className="hq-local-label">ANDAMOOKA, SOUTH AUSTRALIA</div>
  <div className="hq-local-reading">
   <time aria-label="Andamooka local time">{time||'—'}</time>
   {weather&&<><span className="hq-local-divider" aria-hidden="true"/><span className="hq-local-temp"><WeatherIcon weather={weather}/><span>{weather.temperature}°C</span></span></>}
   {!weather&&<span className="hq-local-pending">{unavailable?'Weather unavailable':'Loading weather…'}</span>}
  </div>
  {weather&&<div className="hq-local-condition"><span>{weather.condition}</span><span aria-hidden="true"> · </span><a href={sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={'Weather forecast from '+weather.source}>{weather.source}</a></div>}
  <style jsx>{`
  .hq-local-weather{position:absolute;z-index:10;right:clamp(22px,3.2vw,56px);top:calc(18px + env(safe-area-inset-top));text-align:right;color:#fff2dd;pointer-events:none;font-family:Arial,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 1px 5px #2d170e,0 0 14px #23150dcc}
  .hq-local-label{font-size:10px;letter-spacing:.16em;font-weight:600;line-height:1.5}
  .hq-local-reading{display:flex;justify-content:flex-end;align-items:center;gap:11px;margin:4px 0;font-size:clamp(18px,1.6vw,25px);line-height:1.2;font-weight:400;white-space:nowrap}
  .hq-local-divider{height:18px;width:1px;background:currentColor;opacity:.6}
  .hq-local-temp{display:flex;align-items:center;gap:6px}.hq-local-temp :global(svg){color:#ffd395}
  .hq-local-condition{font-size:10px;letter-spacing:.055em;color:#fff1df}
  .hq-local-condition a{color:inherit;pointer-events:auto;text-decoration:underline;text-underline-offset:2px;text-decoration-color:#fff1df80}
  .hq-local-pending{font-size:10px;opacity:.85}
  @media(max-width:800px) and (orientation:portrait){.hq-local-weather{right:17px;top:calc(16px + env(safe-area-inset-top))}.hq-local-label{font-size:8px;letter-spacing:.12em}.hq-local-reading{font-size:17px;gap:8px;margin:3px 0}.hq-local-temp :global(svg){width:19px;height:19px}.hq-local-divider{height:14px}.hq-local-condition{font-size:9px}}
  `}</style>
 </aside>
}
