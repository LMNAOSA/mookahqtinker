import {NextRequest,NextResponse} from 'next/server';
import {storefront} from '../../../../lib/shopify-storefront';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest,{params}:{params:Promise<{handle:string}>}){
 const {handle}=await params;
 if(!/^[a-z0-9][a-z0-9-]{0,250}$/.test(handle))return NextResponse.json({error:'Invalid product'},{status:400});
 try{
 const data=await storefront<{product:unknown}>(`query Stone($handle:String!){product(handle:$handle){id handle title description productType availableForSale images(first:12){nodes{url altText}} media(first:12){nodes{__typename ... on Video{sources{url mimeType} previewImage{url altText}}}} variants(first:40){nodes{id title availableForSale price{amount currencyCode}}}}}`,{handle},{buyerIp:req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()});
 return NextResponse.json(data.product??{error:'Not found'},{status:data.product?200:404});
 }catch{return NextResponse.json({error:'Product details unavailable'},{status:503})}
}
