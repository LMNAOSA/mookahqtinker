import Link from 'next/link';

type Destination='workshop'|'hq'|'shed'|'opal-sales'|'fire-pit';
const buildings=[
 {id:'workshop',label:'WORKSHOP',href:'/workshop'},
 {id:'hq',label:'HQ',href:'/'},
 {id:'shed',label:'SHED',href:'/shed'},
] as const;
const below=[
 {id:'opal-sales',label:'OPAL',href:'/opal-sales'},
 {id:'fire-pit',label:'FIRE PIT',href:'/fire-pit'},
] as const;

// Precise, lightweight line-art: the three buildings share one baseline,
// with the stairs and fire beneath, as in the approved mobile reference.
function Landmark({name}:{name:Destination}){
 if(name==='workshop'||name==='hq'||name==='shed'){
  const label=name==='workshop'?'WORKSHOP':name==='shed'?'SHED':'HQ';
  return <svg viewBox="0 0 70 52" aria-hidden="true" focusable="false">
   <path d="M3 20 35 3l32 17v29H3Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
   <text x="35" y="35" textAnchor="middle" fill="currentColor" stroke="none" fontFamily="Arial, sans-serif" fontSize={name==='workshop'?'9.5':'12'} letterSpacing=".35" fontWeight="400">{label}</text>
  </svg>;
 }
 if(name==='opal-sales')return <svg viewBox="0 0 70 52" aria-hidden="true" focusable="false">
  <path d="M8 9h32v17h18v17H8Z M8 9l14 11h19v15h17 M22 20v12h18M22 32h11v11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
 </svg>;
 return <svg viewBox="0 0 70 52" aria-hidden="true" focusable="false">
  <path d="M15 37c9 4 31 4 40 0M15 37c-4 8 44 8 40 0M21 42l-4 4M31 43l-2 4M42 43l2 4M51 42l4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none"/>
  <path d="M35 37c-12-7-12-14-5-21 1 7 6 7 5-10 15 10 19 24 0 31Z" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinejoin="round"/>
  <path d="M35 36c-6-5-5-10-1-15 1 5 5 7 1 15Z" fill="none" stroke="currentColor" strokeWidth="1.5"/>
 </svg>;
}

export function SpatialNav({current}:{current:Destination}){
 const draw=(dest:{id:Destination;label:string;href:string})=><Link key={dest.id} href={dest.href}
  className={'spatial-nav__item spatial-nav__item--'+dest.id+(current===dest.id?' spatial-nav__item--active':'')}
  aria-label={dest.id==='hq'?'Mooka Boys HQ home':dest.label}
  aria-current={current===dest.id?'page':undefined} title={dest.label}>
   <Landmark name={dest.id}/>
   {(dest.id==='opal-sales'||dest.id==='fire-pit')&&<span>{dest.label}</span>}
  </Link>;
 return <nav className="spatial-nav" aria-label="Mooka Boys destinations">
  <svg className="spatial-nav__route" viewBox="0 0 240 150" aria-hidden="true" focusable="false"><path d="M48 56 C31 124 65 133 120 133 C192 133 210 104 210 58" /></svg>
  <div className="spatial-nav__buildings">{buildings.map(draw)}</div>
  <div className="spatial-nav__lower">{below.map(draw)}</div>
 </nav>;
}
