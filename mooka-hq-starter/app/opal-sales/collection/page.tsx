import {CabinetGallery} from '../../../components/CabinetGallery';
import {collections,type CollectionId} from '../../../lib/catalog';
import type {Metadata} from 'next';
import {demoStones} from '../../../lib/demo-catalog';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Opal collection | Mooka Boys',description:'Explore crystal, matrix, hard matrix and premium opal.'};
export default async function Gallery({searchParams}:{searchParams:Promise<{collection?:string}>}){
 const {collection}=await searchParams;
 const initial=collections.some(c=>c.id===collection)?collection as CollectionId:'all';
 return <CabinetGallery initial={initial} demoData={process.env.VERCEL_ENV==='preview'?demoStones:undefined}/>;
}
