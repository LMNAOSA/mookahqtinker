'use client';

import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';

const destinations=[
 {label:'HQ',href:'/'},
 {label:'Workshop',href:'/workshop'},
 {label:'Shed',href:'/shed'},
 {label:'Opal Sales',href:'/opal-sales'},
 {label:'Fire Pit',href:'/fire-pit'},
] as const;

export function MookaHeader(){
 const [menuOpen,setMenuOpen]=useState(false);
 const [searchOpen,setSearchOpen]=useState(false);
 const [query,setQuery]=useState('');
 const searchRef=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(searchOpen)searchRef.current?.focus()},[searchOpen]);
 useEffect(()=>{
   if(!menuOpen&&!searchOpen)return;
   const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenuOpen(false);setSearchOpen(false)}};
   window.addEventListener('keydown',close);
   return()=>window.removeEventListener('keydown',close);
 },[menuOpen,searchOpen]);
 const matches=destinations.filter(d=>d.label.toLowerCase().includes(query.toLowerCase().trim()));
 return <header className="mooka-header">
  <button className="mooka-header__icon" aria-label={menuOpen?'Close navigation':'Open navigation'}
    type="button" aria-expanded={menuOpen} aria-controls="mooka-header-menu"
    onClick={()=>{setMenuOpen(x=>!x);setSearchOpen(false)}}>
    {menuOpen?<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7 25 25M25 7 7 25"/></svg>:<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 8h22M5 16h22M5 24h22"/></svg>}
  </button>
  <Link href="/" className="mooka-header__brand" aria-label="Mooka Boys home"><span>MOOKA BOYS</span></Link>
  <button className="mooka-header__icon" type="button"
    aria-label={searchOpen?'Close search':'Search destinations'} aria-expanded={searchOpen}
    aria-controls="mooka-header-search"
    onClick={()=>{setSearchOpen(x=>!x);setMenuOpen(false)}}>
    {searchOpen?<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 7 25 25M25 7 7 25"/></svg>:<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="13" r="8.5"/><path d="m19.5 19.5 8 8"/></svg>}
  </button>
  {menuOpen&&<nav id="mooka-header-menu" className="mooka-header__panel" aria-label="Site navigation">
   {destinations.map(d=><Link href={d.href} key={d.href} onClick={()=>setMenuOpen(false)}>{d.label}</Link>)}
  </nav>}
  {searchOpen&&<div id="mooka-header-search" className="mooka-header__panel mooka-header__panel--search">
   <label htmlFor="mooka-destination-search">FIND A DESTINATION</label>
   <input ref={searchRef} type="search" id="mooka-destination-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Workshop, Shed, Opal…" autoComplete="off"/>
   <nav aria-label="Search results">{matches.length?matches.map(d=><Link key={d.href} href={d.href} onClick={()=>setSearchOpen(false)}>{d.label}</Link>):<p>No matching destinations</p>}</nav>
  </div>}
 </header>;
}
