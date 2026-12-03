import type {Metadata} from 'next';
import {getCatalog} from '../../lib/stones';
import {StoneCatalog} from '../../components/stones/StoneCatalog';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Stones | Mooka Boys',
  description: 'Andamooka opal from the Mooka Boys bench, with exact dimensions and plain-English treatment status.',
  alternates: {canonical: '/stones'},
};

export default async function StonesPage() {
  const {stones, source} = await getCatalog();
  return <StoneCatalog stones={stones} source={source} />;
}
