import 'server-only';
import type {Stone,Photo} from './catalog';

// Real user-supplied photography, uploaded to Shopify Files.
// Preview only. These are NOT Shopify product/variant identifiers.
// testMeta: TEST GRADING VALUES for previewing the grading panel. They are not
// assessments of these stones and never reach the live storefront (preview only).
export type DemoStone=Stone&{images:{nodes:Photo[]};media:{nodes:[]};testMeta?:Record<string,string>};
const cdn='https://cdn.shopify.com/s/files/1/0766/4379/5022/files/';
function photo(name:string,v:string,altText:string):Photo{return {url:cdn+name+'?v='+v,altText}}
function make(o:{handle:string,title:string,productType:string,description:string,price:string,groups:string[],photos:Photo[],testMeta?:Record<string,string>}):DemoStone{
 const price={amount:o.price,currencyCode:'AUD'};
 return {id:'demo:'+o.handle,handle:o.handle,title:o.title,productType:o.productType,description:o.description,availableForSale:false,featuredImage:o.photos[0],priceRange:{minVariantPrice:price},variants:{nodes:[]},collections:{nodes:o.groups.map(handle=>({handle}))},images:{nodes:o.photos},media:{nodes:[]},testMeta:o.testMeta};
}
export const demoStones:DemoStone[]=[
 make({handle:'demo-crystal-416',title:'Andamooka Crystal Opal',productType:'Cut stones',description:'4.16 ct · Andamooka crystal opal.\n\nA polished oval with green, red, orange and blue play-of-colour across changing viewing angles. Approximately thumbnail-sized, about 1 cm high.\n\nDemonstration listing only; not available for purchase.',price:'4600',groups:['crystal','premium'],photos:[
 photo('demo-crystal-416-angle-2.jpg','1795054479','Andamooka crystal opal, red and green play-of-colour'),
 photo('demo-crystal-416-angle-1.jpg','1795054465','Andamooka crystal opal, first angle'),
 photo('demo-crystal-416-angle-3.jpg','1795054491','Andamooka crystal opal, third angle')
 ],testMeta:{body_tone:'N3',brightness:'B4',colours_present:'["Green","Red","Orange","Blue"]',colour_description:'Test value: broad green and red flashes, orange and blue at a low angle.'}}),
 make({handle:'demo-matrix-600g',title:'Top-grade Treated Rainbow Matrix',productType:'Rough / Single',description:'Andamooka treated concrete rainbow matrix opal.\n\nApproximately 600 g; hand-sized. Individual specimen.\n\nDemonstration listing only; not available for purchase.',price:'500',groups:['matrix'],photos:[photo('demo-matrix-600g.jpg','1795054498','Treated Andamooka rainbow matrix specimen, approximately 600 g')],testMeta:{body_tone:'N2',brightness:'B2',colours_present:'["Blue","Violet"]'}}),
 make({handle:'demo-matrix-1kg',title:'Treated Andamooka Rainbow Matrix',productType:'Rough / Single',description:'Treated Andamooka rainbow matrix opal.\n\nApproximately 1 kg. Approximate dimensions: 20 cm long × 12 cm wide × 7 cm thick. Individual specimen.\n\nDemonstration listing only; not available for purchase.',price:'800',groups:['matrix'],photos:[
 photo('demo-matrix-1kg-angle-1.jpg','1795054505','Treated Andamooka rainbow matrix specimen, first angle'),
 photo('demo-matrix-1kg-angle-2.jpg','1795054511','Treated Andamooka rainbow matrix specimen, second angle'),
 photo('demo-matrix-1kg-angle-3.jpg','1795054516','Treated Andamooka rainbow matrix specimen, side view'),
 photo('demo-matrix-1kg-angle-4.jpg','1795054523','Treated Andamooka rainbow matrix specimen, fourth angle')
 ]})
];
