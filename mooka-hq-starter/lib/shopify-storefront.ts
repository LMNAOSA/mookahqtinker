import 'server-only';
// Canonical myshopifyDomain returned by the connected store's Admin API.
// Do not use a redirected storefront domain for a GraphQL POST.
const host=process.env.SHOPIFY_STORE_DOMAIN||'ichdm6-wk.myshopify.com';
const endpoint='https://'+host+'/api/2026-10/graphql.json';
type Envelope<T>={data?:T;errors?:{message:string}[]};
export async function storefront<T>(query:string,variables:Record<string,unknown>={},options:{buyerIp?:string;mutation?:boolean}={}):Promise<T>{
 if(!/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(host))throw Error('Invalid Shopify store domain');
 const headers:Record<string,string>={'Content-Type':'application/json','Accept':'application/json'};
 const privateToken=process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN;
 const publicToken=process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
 if(privateToken)headers['Shopify-Storefront-Private-Token']=privateToken;
 else if(publicToken)headers['X-Shopify-Storefront-Access-Token']=publicToken;
 if(options.buyerIp)headers['Shopify-Storefront-Buyer-IP']=options.buyerIp;
 const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({query,variables}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 const body=await response.text();
 let result:Envelope<T>;
 try{result=JSON.parse(body)}catch{throw Error('Storefront returned non-JSON HTTP '+response.status)}
 if(!response.ok||result.errors?.length||!result.data){
  // Only GraphQL error messages; never log request headers, tokens or raw bodies.
  console.error('Storefront GraphQL error',response.status,result.errors?.map(x=>x.message.slice(0,400)));
  throw Error('Storefront request failed (HTTP '+response.status+')');
 }
 return result.data;
}
