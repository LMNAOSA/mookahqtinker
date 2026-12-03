'use client';
import {useState,type CSSProperties} from 'react';
import './machine-inspection.css';

type Video={title:string;src:string;poster?:string;captions?:string};
type Review={quote:string;author:string;context?:string};
type FinishedOpal={name:string;image:string;href?:string;description?:string};
export type WorkshopMachine={
 model:'CB8V'|'CB6V';
 subheading:string;
 description:string;
 wheelSpec:string;
 motorSpec:string;
 purchaseUrl:string;
 detailImage?:string;
 videos?:readonly Video[];
 reviews?:readonly Review[];
 finishedOpals?:readonly FinishedOpal[];
};
type Section='overview'|'videos'|'reviews'|'opals';
const sections:[Section,string][]=[['overview','Overview'],['videos','Videos'],['reviews','Reviews'],['opals','Opals cut']];
type Props={machine:WorkshopMachine;roomImage:string;crop:readonly [number,number,number,number];onClose:()=>void};
export function MachineInspection({machine,roomImage,crop,onClose}:Props){
 const [section,setSection]=useState<Section>('overview');
 const [x,y,w,h]=crop;
 const cropped:CSSProperties={
  backgroundImage:'url('+roomImage+')',
  backgroundSize:(10000/w)+'% '+(10000/h)+'%',
  backgroundPosition:(x/(100-w)*100)+'% '+(y/(100-h)*100)+'%'
 };
 const tabId=(s:Section)=>'machine-'+machine.model+'-'+s;
 return <div className="machine-panel">
  <header className="machine-panel__header">
   <div className="machine-panel__photo" style={machine.detailImage?{backgroundImage:'url('+machine.detailImage+')'}:cropped} role="img" aria-label={'Highland Park '+machine.model+' in the workshop'}/>
   <div className="machine-panel__heading">
    <span className="machine-panel__eyebrow">HIGHLAND PARK / OUR WORKSHOP</span>
    <h2 id="room-detail-title">{machine.model}</h2>
    <span className="machine-panel__subtitle">{machine.subheading}</span>
   </div>
   <button className="machine-panel__close" aria-label="Return to workshop" type="button" onClick={onClose}>×</button>
  </header>
  <div className="machine-panel__tabs" role="tablist" aria-label={'Explore the '+machine.model}>
   {sections.map(([id,name])=><button key={id} role="tab" type="button" id={tabId(id)} aria-selected={section===id} aria-controls={tabId(id)+'-panel'} tabIndex={section===id?0:-1} onClick={()=>setSection(id)}>{name}</button>)}
  </div>
  <section className="machine-panel__body" role="tabpanel" id={tabId(section)+'-panel'} aria-labelledby={tabId(section)} tabIndex={0}>
   {section==='overview'&&<>
    <p>{machine.description}</p>
    <div className="machine-panel__specs"><span>{machine.wheelSpec}</span><span>{machine.motorSpec}</span></div>
   </>}
   {section==='videos'&&<div className="machine-panel__media">
    {machine.videos?.length?machine.videos.map((film,i)=><figure key={film.src}><video src={film.src} poster={film.poster} preload="metadata" controls playsInline>{film.captions&&<track kind="captions" src={film.captions} srcLang="en" label="English"/>}</video><figcaption>{film.title}</figcaption></figure>):<p className="machine-panel__empty"><strong>Coming soon</strong><span>Videos from the workshop.</span></p>}
   </div>}
   {section==='reviews'&&<div className="machine-panel__reviews">
    {machine.reviews?.length?machine.reviews.map((review,i)=><blockquote key={i}><p>“{review.quote}”</p><footer>{review.author}{review.context?' · '+review.context:''}</footer></blockquote>):<p className="machine-panel__empty"><strong>Coming soon</strong><span>First-hand reviews of this machine.</span></p>}
   </div>}
   {section==='opals'&&<div className="machine-panel__stones">
    {machine.finishedOpals?.length?machine.finishedOpals.map((stone,i)=><div className="machine-panel__stone" key={i}><img src={stone.image} alt={stone.name} loading="lazy"/><span>{stone.name}</span>{stone.description&&<small>{stone.description}</small>}{stone.href&&<a href={stone.href}>View opal</a>}</div>):<p className="machine-panel__empty"><strong>Coming soon</strong><span>Opals cut and polished on this machine.</span></p>}
   </div>}
  </section>
  <footer className="machine-panel__footer">
   <button type="button" className="machine-panel__return" onClick={onClose}>BACK TO WORKSHOP</button>
   <a className="machine-panel__purchase" href={machine.purchaseUrl} target="_blank" rel="noopener noreferrer" aria-label={'Buy now: Highland Park '+machine.model+' at Flatlap Australia'}>Buy now</a>
  </footer>
 </div>;
}
