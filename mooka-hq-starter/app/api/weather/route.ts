import { NextResponse } from 'next/server';

export const revalidate = 600;
// Public approximate town centre, not a visitor location.
const ENDPOINT='https://api.open-meteo.com/v1/forecast?latitude=-30.45&longitude=137.16&current=temperature_2m,weather_code,is_day&timezone=Australia%2FAdelaide';
export async function GET() {
  try {
    const response=await fetch(ENDPOINT,{next:{revalidate:600}});
    if(!response.ok) throw new Error('Weather service unavailable');
    const data=await response.json();
    if(typeof data.current?.temperature_2m!=='number') throw new Error('Invalid weather data');
    return NextResponse.json({temperature:data.current.temperature_2m,code:data.current.weather_code,isDay:Boolean(data.current.is_day)},{headers:{'Cache-Control':'public, s-maxage=600, stale-while-revalidate=1200'}});
  } catch {
    return NextResponse.json({temperature:null,code:null,isDay:null},{status:503});
  }
}
