import {NextRequest,NextResponse} from 'next/server';
import {storefront} from '../../../lib/shopify-storefront';
import {collections,type Stone} from '../../../lib/catalog';
export const dynamic='force-dynamic';
const fields=`nodes {id handle title productType description availableForSale featuredImage {url altText} priceRange {minVariantPrice {amount currencyCode}} variants(first:4){nodes{id title availableForSale price{amount currencyCode}}} collections(first:5){nodes{handle}}} pageInfo {hasNextPage endCursor}`;
type Page={nodes:Stone[];pageInfo:{hasNextPage:boolean;endCursor:string|null}};
export async function GET(req:NextRequest){
 const params=req.nextUrl.searchParams;
 const requested=params.get('collection')??'all';
 const collection=collections.some(c=>c.id===requested)?requested:'all';
 const after=params.get('after')||null;
 const buyerIp=req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
 // Keep the showroom taxonomy independent of the merchandise collections.
 // Require the opal tag AND a recognised material/premium tag so the existing
 // merchandise collection named Opal cannot introduce unrelated products.
 const category=collection==='all'?'(tag:crystal OR tag:matrix OR tag:hard-matrix OR tag:premium)':'tag:'+collection;
 const search='tag:opal AND '+category;
 try{
  const data=await storefront<{products:Page}>(`query Cabinet($after:String,$search:String!){products(first:12,after:$after,query:$search,sortKey:CREATED_AT,reverse:true){${fields}}}`,{after,search},{buyerIp});
  return NextResponse.json({...data.products,connected:true});
 }catch(e){
  console.error('Catalog unavailable',e instanceof Error?e.message:e);
  return NextResponse.json({connected:false,nodes:[],pageInfo:{hasNextPage:false,endCursor:null}},{status:503});
 }
}
