import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

// Derived directly from the user's approved 5504 x 3072 PNG from the ZIP.
// Master SHA256: 4fe90d96027a2edb61164f0e071edcec0e0f6a96716083945e93d0c00783e9ae
// These are precomputed proportional Lanczos WebP renditions, not AI-generated.
const assets=[
 {name:'heritage-obsidian-3840.webp',url:'https://cdn.openart.ai/openart-uploads/production/attachment-transfers/34e79587390784b430dbd057ddebc7c075539cba81ecf7e0ee36461557df4ad7.webp',sha:'f723789f7023b6e79667d7a68f22eac489d52ea5005c9e0654ec8ff3d536dc42'},
 {name:'heritage-obsidian-1920.webp',url:'https://cdn.openart.ai/openart-uploads/production/attachment-transfers/89035514523376a15d30bad8cc2b4b52e50cbfbb87bd9c618fe86b1b009cc6a5.webp',sha:'bab5ea999a777cdc7d84dbde7ec83553534ab8e5be09413a620e8552cdef9063'}
];
const dir=join(process.cwd(),'public','assets');
await mkdir(dir,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const a of assets){
 const dest=join(dir,a.name);
 let b;
 try{b=await readFile(dest)}catch(e){if(e.code!=='ENOENT')throw e}
 if(!b||hash(b)!==a.sha){
  const response=await fetch(a.url,{signal:AbortSignal.timeout(45000)});
  if(!response.ok)throw new Error('Approved master rendition unavailable: '+a.name+' / '+response.status);
  b=Buffer.from(await response.arrayBuffer());
  if(hash(b)!==a.sha)throw new Error('Approved rendition integrity check failed: '+a.name);
  await writeFile(dest,b);
 }
 console.log('HERITAGE VERIFIED '+a.name+' '+a.sha+' ('+b.length+' bytes)');
}


// Approved outline-only illuminated incision. Do not write to either locked room asset.
const {default:sharp}=await import('sharp');
const studies=[
 {id:'outline',url:'https://cdn.openart.ai/openart-ai/production/2026-11/create-image/lKmAZMwE85Vhdrb3DrgV/image_1795050965355_5ef4225e_1795050966442_6963939f.png'}
];
const W=1080,H=636;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
for(const study of studies){
 const response=await fetch(study.url,{signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw new Error('OpenArt sign study unavailable: '+study.id+' / '+response.status);
 const source=Buffer.from(await response.arrayBuffer());
 const meta=await sharp(source).metadata();
 if(meta.width!==5504||meta.height!==3072)throw new Error('Unexpected sign study dimensions: '+study.id);
 // Lock the exact registration verified in the approved preview build.
 const left=54,right=1031,top=30;
 const span=right-left;
 const bottom=clamp(top+span*(575/984),top+350,H-5);
 // Only the middle of the panel is composited. Frame, spotlights, rest of
 // the master and outside board region stay as their original separate asset.
 const region={x:.15,y:.016,w:.70,h:.965};
 const x0=left+span*region.x,y0=top+(bottom-top)*region.y;
 const x1=x0+span*region.w,y1=y0+(bottom-top)*region.h;
 const l=Math.round(x0/W*meta.width),t=Math.round(y0/H*meta.height);
 const rr=Math.round(x1/W*meta.width),bb=Math.round(y1/H*meta.height);
 // Match the exact aspect of the destination patch: original timber frame
 // is x=646..954, y=283..467 on the 1600x893 review.
 const pw=1120,ph=Math.round(pw*(184*region.h)/(308*region.w));
 const raw=await sharp(source).extract({left:l,top:t,width:rr-l,height:bb-t}).resize(pw,ph,{fit:'fill'}).ensureAlpha().raw().toBuffer();
 for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){
  const q=Math.min(x/(pw*.09),(pw-1-x)/(pw*.09),y/(ph*.055),(ph-1-y)/(ph*.055),1);
  const a=clamp(q,0,1);raw[(y*pw+x)*4+3]=Math.round(255*a*a*(3-2*a));
 }
 const patch=await sharp(raw,{raw:{width:pw,height:ph,channels:4}}).webp({quality:96,alphaQuality:100}).toBuffer();
 await writeFile(join(dir,'heritage-sign-'+study.id+'.webp'),patch);
 console.log('HERITAGE APPROVED OUTLINE SHA256 '+hash(patch));
 console.log('HERITAGE SIGN '+study.id+' frame='+[left,top,right,bottom].map(Math.round).join(',')+' patch='+pw+'x'+ph);
}


// Locked approved portrait, resource ycrSKvfAgJBka3xw1whB, 3072 × 5504.
// No re-generation, cropping, color adjustments, or desktop changes.
const portraitURL='https://cdn.openart.ai/openart-ai/production/2026-11/create-image/lKmAZMwE85Vhdrb3DrgV/image_1795056533095_8b1ee8ed_1795056534096_6ca6f31a.png';
const portraitResponse=await fetch(portraitURL,{signal:AbortSignal.timeout(60000)});
if(!portraitResponse.ok)throw Error('Approved portrait unavailable: '+portraitResponse.status);
const portrait=Buffer.from(await portraitResponse.arrayBuffer());
const pm=await sharp(portrait).metadata();
if(pm.format!=='png'||pm.width!==3072||pm.height!==5504)throw Error('Unexpected approved portrait dimensions');
if(hash(portrait)!=='eac7fa062ddb4af0e4a846ac5627274d1d833257e4fee17ee08b17943b541bad')throw Error('Approved portrait master integrity check failed');
console.log('HERITAGE PORTRAIT MASTER SHA256 '+hash(portrait));
for(const width of [1080,1536]){
 const asset=await sharp(portrait).resize({width,kernel:'lanczos3'}).webp({quality:91,effort:5}).toBuffer();
 await writeFile(join(dir,'heritage-portrait-'+width+'.webp'),asset);
 console.log('HERITAGE PORTRAIT '+width+' '+hash(asset)+' '+asset.length+' bytes');
}


// Landing page master and title: exact user-uploaded files, November 20.
// The title PNG is a transparent rendering of MookaFont(1).svg, trimmed only to
// its visible bounding box. No regenerated lettering; no change to the hero.
async function lockedAsset(url,sha,label){
 const res=await fetch(url,{signal:AbortSignal.timeout(60000)});
 if(!res.ok)throw Error(label+' unavailable: '+res.status);
 const bytes=Buffer.from(await res.arrayBuffer());
 if(hash(bytes)!==sha)throw Error(label+' failed integrity check');
 console.log(label+' VERIFIED '+sha);
 return bytes;
}
// Definitive source: Mooka Boys HQ_HERO.png, extracted from user ZIP.
// 14999 x 8447 RGBA PNG, 153783812 bytes.
// Master SHA256 aaee26be48779574d27ba416e6595fdd70a5ef2ebbceb365d4209b49f445765f.
// Renditions below were generated directly from that original using Lanczos,
// with source ICC profile preserved; no AI or modifications to composition.
const hqRenditions=[
 {width:3840,height:2163,sha:'822b91663cd9ec9760662b14102b6c650f2c7a35ff450308f9fe078a66f05cf7',url:'https://cdn.openart.ai/openart-uploads/production/attachment-transfers/497a95b80a78fdc2e5fa8405f529eba2c535cddb3a5f7e81e07077b8d1398cf1.webp'},
 {width:1920,height:1081,sha:'14ce9e35adbd67fec2e272ffcc6577c50913723bb68289e2bb29c576bb8054b7',url:'https://cdn.openart.ai/openart-uploads/production/attachment-transfers/786630d14f2ebac170e439b2a3c276e61e90d181820b8f8c81e133857345320f.webp'}
];
for(const rendition of hqRenditions){
 const bytes=await lockedAsset(rendition.url,rendition.sha,'HQ DEFINITIVE MASTER RENDITION '+rendition.width);
 const meta=await sharp(bytes).metadata();
 if(meta.width!==rendition.width||meta.height!==rendition.height)throw Error('Incorrect definitive HQ rendition dimensions');
 await writeFile(join(dir,'hq-master-'+rendition.width+'.webp'),bytes);
}
const hqTitle=await lockedAsset('https://cdn.openart.ai/openart-uploads/production/attachment-transfers/9bef9c6056895cd54831e04fd8d7d5dc7317e1842f69c2b703ca9e8106bc7817.png','3088e80a063648364d9eace8a9190b56d8463c0d7363ef28cc93145303a73892','HQ APPROVED TITLE');
await writeFile(join(dir,'hq-locked-title.webp'),await sharp(hqTitle).webp({lossless:true,effort:5}).toBuffer());


// Approved Workshop landscape, OpenArt resource nqDDi8aOxJsgaQwMfxaT.
// Use the identical photograph for desktop and mobile panning; no portrait re-generation.
const workshop=await lockedAsset('https://cdn.openart.ai/openart-ai/production/2026-11/create-image/lKmAZMwE85Vhdrb3DrgV/gpt-image-2-6-sunburst-edit-1_1795154883670_c6e9860c.png','fd24d4cdc65ed0add789b1aa47f2a1cda75b975b306d6ff297c4cbcf6b98cef3','WORKSHOP APPROVED MASTER');
const workshopMeta=await sharp(workshop).metadata();
if(workshopMeta.format!=='png'||workshopMeta.width!==3584||workshopMeta.height!==2016)throw Error('Unexpected approved Workshop master dimensions');
for(const width of [1920,3584]){
 const bytes=await sharp(workshop).resize({width,kernel:'lanczos3',withoutEnlargement:true}).webp({quality:94,effort:5}).toBuffer();
 await writeFile(join(dir,'workshop-master-'+width+'.webp'),bytes);
 console.log('WORKSHOP RENDITION '+width+' '+hash(bytes)+' '+bytes.length+' bytes');
}


// Approved alternate night photograph, OpenArt resource xu1n99ESVTwgfJIi0wWs.
// Preserve the day master and all original renditions.
const night=await lockedAsset('https://cdn.openart.ai/openart-ai/production/2026-11/create-image/lKmAZMwE85Vhdrb3DrgV/gpt-image-2-6-sunburst-edit-1_1795162808184_1881836d.png','22bfa0b4522539a0a9bd9b2e00cae05f891b188728e090c0641261a0cdc7d14b','HQ APPROVED NIGHT MASTER');
const nm=await sharp(night).metadata();
if(nm.format!=='png'||nm.width!==3584||nm.height!==2016)throw Error('Unexpected night master dimensions');
for(const width of [1920,3584]){
 const bytes=await sharp(night).resize({width,kernel:'lanczos3',withoutEnlargement:true}).webp({quality:94,effort:5}).toBuffer();
 await writeFile(join(dir,'hq-night-'+width+'.webp'),bytes);
 console.log('HQ NIGHT RENDITION '+width+' '+hash(bytes)+' '+bytes.length+' bytes');
}
