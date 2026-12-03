/** Shared storefront taxonomy. HQ/Shopify publishing must write exact collection
 * handles and product types; Premium is independent of the material collection. */
export const collections = [
 {id:'crystal',label:'Crystal',description:'Crystal opal'},
 {id:'matrix',label:'Matrix',description:'Matrix opal'},
 {id:'all',label:'All opals',description:'The entire collection'},
 {id:'hard-matrix',label:'Hard Matrix',description:'Hard matrix opal'},
 {id:'premium',label:'Premium',description:'Our premium selection'},
] as const;
export type CollectionId=typeof collections[number]['id'];
export type Stage='all'|'rough'|'rubs'|'cut';
export type Format='all'|'single'|'parcel';
export const stages=[{id:'all',label:'All stages'},{id:'rough',label:'Rough'},{id:'rubs',label:'Rubs'},{id:'cut',label:'Cut stones'}] as const;
export const formats=[{id:'all',label:'All formats'},{id:'single',label:'Singles'},{id:'parcel',label:'Parcels'}] as const;
export const productTypes={
 rough:{single:'Rough / Single',parcel:'Rough / Parcel'},
 rubs:{single:'Rubs / Single',parcel:'Rubs / Parcel'},
 cut:{single:'Cut stones'}
} as const;
export type Photo={url:string;altText:string|null};
export type Stone={id:string;handle:string;title:string;productType:string;description:string;availableForSale:boolean;featuredImage:Photo|null;priceRange:{minVariantPrice:{amount:string;currencyCode:string}};variants:{nodes:{id:string;title:string;availableForSale:boolean;price:{amount:string;currencyCode:string}}[]};collections:{nodes:{handle:string}[]}};
export function classify(type:string):{stage:Stage;format:Format}{
 const t=type.trim().toLowerCase();
 if(t==='rough / single')return {stage:'rough',format:'single'};
 if(t==='rough / parcel')return {stage:'rough',format:'parcel'};
 if(t==='rubs / single')return {stage:'rubs',format:'single'};
 if(t==='rubs / parcel')return {stage:'rubs',format:'parcel'};
 if(t==='cut stones')return {stage:'cut',format:'single'};
 return {stage:'all',format:'all'};
}
export function money(amount:string,currency:string){return new Intl.NumberFormat('en-AU',{style:'currency',currency}).format(Number(amount))}
