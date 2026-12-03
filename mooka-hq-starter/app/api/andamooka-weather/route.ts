import {NextResponse} from 'next/server';
// Fixed Andamooka township coordinates; independent of the visitor's location.
const LAT=-30.4485,LON=137.1651;
type Weather={temperature:number;condition:string;icon:'sun'|'cloud'|'partly'|'rain'|'storm'|'fog'|'snow';source:string;modelTime:string;day:boolean};
function classify(code:string):Pick<Weather,'condition'|'icon'>{
 if(code.includes('thunder'))return {condition:'Thunderstorms',icon:'storm'};
 if(code.includes('snow')||code.includes('sleet'))return {condition:'Snow / sleet',icon:'snow'};
 if(code.includes('rain'))return {condition:'Rain',icon:'rain'};
 if(code.includes('fog'))return {condition:'Fog',icon:'fog'};
 if(code.includes('partlycloudy')||code.includes('fair'))return {condition:'Partly cloudy',icon:'partly'};
 if(code.includes('cloudy'))return {condition:'Cloudy',icon:'cloud'};
 return {condition:'Clear',icon:'sun'};
}
async function openMeteo(key:string):Promise<Weather>{
 const u=new URL('https://customer-api.open-meteo.com/v1/forecast');
 u.search=new URLSearchParams({latitude:String(LAT),longitude:String(LON),current:'temperature_2m,weather_code,is_day',timezone:'UTC',apikey:key}).toString();
 const r=await fetch(u,{next:{revalidate:900},signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Weather provider unavailable');
 const d=await r.json(),c=d.current,n=Number(c?.weather_code),t=c?.temperature_2m;
 if(typeof t!=='number'||!Number.isFinite(t)||!Number.isFinite(n)||typeof c.time!=='string')throw Error('Invalid weather');
 const symbol=n===0?'clearsky':n<=2?'partlycloudy':n===3?'cloudy':n<=48?'fog':n>=95?'thunder':n>=71&&n<=77||n>=85&&n<=86?'snow':'rain';
 return {temperature:Math.round(t),...classify(symbol),source:'Open-Meteo',modelTime:c.time.endsWith('Z')?c.time:c.time+'Z',day:c.is_day===1};
}
async function met():Promise<Weather>{
 const r=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+LAT+'&lon='+LON,{headers:{'User-Agent':'MookaBoysHQ/1.0 (https://www.mookaboys.com.au)'},next:{revalidate:1800},signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('Weather provider unavailable');
 const d=await r.json();const series=d?.properties?.timeseries;
 if(!Array.isArray(series)||!series.length)throw Error('No weather');
 const now=Date.now();
 const current=series.find((x:{time:string})=>Date.parse(x.time)>=now-1800000)??series[0];
 const t=current?.data?.instant?.details?.air_temperature;
 const symbol=current?.data?.next_1_hours?.summary?.symbol_code??current?.data?.next_6_hours?.summary?.symbol_code;
 if(typeof t!=='number'||!Number.isFinite(t)||typeof symbol!=='string'||typeof current.time!=='string')throw Error('Incomplete weather');
 return {temperature:Math.round(t),...classify(symbol),source:'MET Norway',modelTime:current.time,day:!symbol.includes('_night')};
}
export async function GET(){
 try{
  let data:Weather;
  const key=process.env.OPEN_METEO_API_KEY;
  if(key){try{data=await openMeteo(key)}catch{data=await met()}}else data=await met();
  return NextResponse.json(data,{headers:{'Cache-Control':'public, s-maxage=900, stale-while-revalidate=600'}});
 }catch{return NextResponse.json({error:'Weather temporarily unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
