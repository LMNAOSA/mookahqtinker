import type {Metadata} from 'next';
import CompoundPage from './compound/page';
import {brandFontClass} from '../lib/fonts';

// Launch: the compound is the homepage. /compound keeps working and points
// search engines here as the canonical address.
export const metadata: Metadata = {
  title: 'Mooka Boys HQ | Andamooka, South Australia',
  description: 'Andamooka opal from the Mooka Boys compound: the cutting bench, HQ, the pioneer ledger, the fire pit, and the Opal Showroom.',
  alternates: {canonical: '/'},
};

export default function Home() {
  return <div className={brandFontClass}><CompoundPage /></div>;
}
