import type {Metadata} from 'next';
import {CompoundEngine} from '../../components/compound/CompoundEngine';

// The homepage renders this same compound, so search engines are pointed there.
export const metadata: Metadata = {
  title: 'Compound | Mooka Boys HQ',
  alternates: {canonical: '/'},
};

export default function CompoundPage() {
  return (
    <main className="compound-page">
      <h1 style={{position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap'}}>
        Mooka Boys HQ compound
      </h1>
      <CompoundEngine />
    </main>
  );
}
