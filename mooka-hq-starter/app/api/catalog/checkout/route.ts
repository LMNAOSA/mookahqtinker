import {NextRequest,NextResponse} from 'next/server';
import {storefront} from '../../../../lib/shopify-storefront';
export async function POST(req:NextRequest){
 try{
  const {id}=await req.json();
  if(typeof id!=='string'||!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(id))return NextResponse.json({error:'Invalid stone selection'},{status:400});
  const data=await storefront<{cartCreate:{cart:{checkoutUrl:string}|null;userErrors:{message:string}[]}}>(`mutation Checkout($id:ID!){cartCreate(input:{lines:[{merchandiseId:$id,quantity:1}]}){cart{checkoutUrl} userErrors{message}}}`,{id},{mutation:true,buyerIp:req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()});
  const checkout=data.cartCreate.cart?.checkoutUrl;
  if(data.cartCreate.userErrors.length||!checkout||new URL(checkout).protocol!=='https:')return NextResponse.json({error:'This stone could not be added to checkout. Please check availability.'},{status:409});
  return NextResponse.json({checkout});
 }catch{return NextResponse.json({error:'Checkout is temporarily unavailable.'},{status:503})}
}
