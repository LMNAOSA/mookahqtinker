import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getStone} from '../../../lib/stones';
import {StoneDetail} from '../../../components/stones/StoneDetail';

export const dynamic = 'force-dynamic';

type Props = {params: Promise<{slug: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug} = await params;
  const found = await getStone(slug);
  return {
    title: found ? `${found.stone.title} | Mooka Boys` : 'Stone | Mooka Boys',
    // Only real Shopify listings are indexed; demonstration entries (previews) stay out.
    ...(found?.source === 'shopify'
      ? {alternates: {canonical: `/stones/${slug}`}}
      : {robots: {index: false, follow: false}}),
  };
}

export default async function StonePage({params}: Props) {
  const {slug} = await params;
  const found = await getStone(slug);
  if (!found) notFound();
  return <StoneDetail stone={found.stone} source={found.source} />;
}
