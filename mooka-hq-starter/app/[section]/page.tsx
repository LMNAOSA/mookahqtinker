import {notFound} from 'next/navigation';
import {MookaHeader} from '../../components/MookaHeader';
import {SpatialNav} from '../../components/SpatialNav';
import {demoStones} from '../../lib/demo-catalog';
import {HeritageShowroom} from '../../components/HeritageShowroom';
import {WorkshopScene} from '../../components/ImmersiveRoom';

const sections={
 hq:{name:'HQ',showTitle:false},
 workshop:{name:'WORKSHOP',showTitle:true},
 shed:{name:'SHED',showTitle:true},
 'opal-sales':{name:'OPAL SHOWROOM',showTitle:true},
 'fire-pit':{name:'FIRE PIT',showTitle:false},
} as const;
type Slug=keyof typeof sections;

export function generateStaticParams(){
 return Object.keys(sections).map(section=>({section}));
}

export default async function Section({params}:{params:Promise<{section:string}>}){
 const {section}=await params;
 if(!(section in sections))notFound();
 if(section==='opal-sales')return <HeritageShowroom demoData={process.env.VERCEL_ENV==='preview'?demoStones:undefined}/>;
 if(section==='workshop')return <WorkshopScene/>;
 const page=sections[section as Slug];
 return <main className="immersive-hq">
  <section className="immersive-hq__hero section-scene" aria-label={page.name+' — Mooka Boys'}>
   {/* The same approved compound photograph provides a continuous site world
       until individually approved interiors are supplied. */}
   <picture className="immersive-hq__photo">
    <source media="(max-width:800px)" srcSet="/assets/hq-dusk-1920.webp"/>
    <img src="/assets/hq-dusk-3840.webp" alt="Mooka Boys' Andamooka compound at golden hour" fetchPriority="high"/>
   </picture>
   <MookaHeader/>
   <SpatialNav current={section as Slug}/>
   {(section==='shed'||section==='fire-pit'||section==='hq')
    ?<div className="section-scene__coming-soon" role="status"><p>{page.name}</p><h1>Coming soon</h1></div>
    :page.showTitle
      ?<h1 className="section-scene__title">{page.name}</h1>
      :<h1 className="immersive-hq__sr">{page.name}</h1>}
  </section>
 </main>;
}
