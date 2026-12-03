import 'server-only';
import {cache} from 'react';
import {headers} from 'next/headers';
import {storefront} from './shopify-storefront';
import {classify, money} from './catalog';
import type {Stone, Photo} from './catalog';
import {demoStones} from './demo-catalog';
import {parseBodyTone, parseBrightness, parseColours, parseGrading, type Brightness, type OpalGrading, type PlayColour} from './grading';

// Catalog and PDP data. Optical-truth fields come from Shopify product
// metafields in the `custom` namespace. Anything missing is shown as missing,
// never guessed:
//   custom.variety          Black | Crystal | Jelly | Hard Matrix | Rainbow Matrix | Concrete Matrix
//   custom.body_tone        N1 … N9 (standard body-tone reference)
//   custom.brightness       B1 … B5 (standard brightness reference)
//   custom.colours_present  list: Red | Orange | Yellow | Green | Blue | Violet
//   custom.colour_description optional plain-English note
//   custom.dimensions_mm    "L × W × D" in millimetres
//   custom.carat_weight     number
//   custom.treatment        plain-English disclosure, e.g. "Solid Natural · Untreated"
//   custom.origin           field/horizon when known (tier 1)
//   custom.studio_video     Shopify video (file reference), studio light
//   custom.daylight_video   Shopify video (file reference), unedited outdoor daylight
//   custom.hand_scale_image Shopify image (file reference), the stone in hand

export const varieties = ['Black', 'Crystal', 'Jelly', 'Hard Matrix', 'Rainbow Matrix'] as const;
export type Variety = typeof varieties[number];

/** Tier 2 origin attribution, used whenever no field/horizon is recorded. */
export const BASIN_ATTRIBUTION = 'Diagnostic Eromanga Basin Attribution';

export type CatalogStone = {
  id: string;
  handle: string;
  title: string;
  stage: string;
  variety: Variety | null;
  bodyTone: string | null;
  /** B1–B5, or null when not assessed. Used by the showroom case to choose stones. */
  brightness: Brightness | null;
  /** Colours recorded in the play-of-colour, spectral order; empty when not recorded. */
  colours: PlayColour[];
  dimensions: string | null;
  carats: string | null;
  treatment: string | null;
  origin: string | null;
  price: string;
  image: {url: string; alt: string} | null;
  daylightVideo: string | null;
  variantId: string | null;
  available: boolean;
};

export type StoneDetail = CatalogStone & {
  description: string;
  images: {url: string; alt: string}[];
  studioVideo: string | null;
  handScale: {url: string; alt: string} | null;
  /** Body tone, brightness and observed colours (see lib/grading.ts). */
  grading: OpalGrading;
};

type Metafield = {
  key: string;
  value: string;
  reference?: {sources?: {url: string; mimeType: string}[]; image?: {url: string; altText: string | null} | null} | null;
} | null;
type ShopStone = Stone & {metafields: Metafield[]};
type ShopDetail = ShopStone & {images: {nodes: Photo[]}};

const KEYS = ['variety', 'body_tone', 'brightness', 'colours_present', 'colour_description', 'dimensions_mm', 'carat_weight', 'treatment', 'origin', 'daylight_video', 'studio_video', 'hand_scale_image'];
const identifiers = KEYS.map(key => `{namespace:"custom",key:"${key}"}`).join(',');
const FIELDS = `id handle title productType description availableForSale featuredImage{url altText}
  priceRange{minVariantPrice{amount currencyCode}} variants(first:2){nodes{id title availableForSale price{amount currencyCode}}}
  collections(first:5){nodes{handle}}
  metafields(identifiers:[${identifiers}]){key value reference{... on Video{sources{url mimeType}} ... on MediaImage{image{url altText}}}}`;
const listQuery = `query Stones($search:String!){products(first:48,query:$search,sortKey:CREATED_AT,reverse:true){nodes{${FIELDS}}}}`;
const detailQuery = `query Stone($handle:String!){product(handle:$handle){${FIELDS} images(first:8){nodes{url altText}}}}`;
const SEARCH = 'tag:opal AND (tag:crystal OR tag:matrix OR tag:hard-matrix OR tag:premium)';

// The public domains. Demo stones never appear on these, whatever Vercel reports.
const LIVE_HOSTS = new Set(['mookaboys.com.au', 'www.mookaboys.com.au']);

/**
 * Preview builds show the locked demo stones so layouts can be reviewed.
 * True when Vercel reports a preview build, or when a branch other than main is
 * opened on its own *.vercel.app address (some branch builds report "production").
 * Never true on the public domains.
 */
async function previewMode(): Promise<boolean> {
  if (process.env.MOOKA_LOCAL_QA === '1') return true;
  let host = '';
  try {
    host = ((await headers()).get('host') || '').split(':')[0].toLowerCase();
  } catch {
    host = '';
  }
  if (LIVE_HOSTS.has(host)) return false;
  if (process.env.VERCEL_ENV === 'preview') return true;
  const ref = (process.env.VERCEL_GIT_COMMIT_REF || '').trim();
  return Boolean(ref && ref !== 'main' && host.endsWith('.vercel.app'));
}

function varietyFrom(raw: string | undefined, collections: string[]): Variety | null {
  const v = raw?.trim().toLowerCase();
  if (v) {
    if (v.startsWith('black')) return 'Black';
    if (v.startsWith('crystal')) return 'Crystal';
    if (v.startsWith('jelly')) return 'Jelly';
    if (v.startsWith('hard')) return 'Hard Matrix';
    if (v.includes('matrix') || v.includes('concrete') || v.includes('rainbow')) return 'Rainbow Matrix';
  }
  // Fall back to the store's existing material collections only.
  if (collections.includes('crystal')) return 'Crystal';
  if (collections.includes('hard-matrix')) return 'Hard Matrix';
  if (collections.includes('matrix')) return 'Rainbow Matrix';
  return null;
}

function metaMap(s: ShopStone) {
  return Object.fromEntries((s.metafields ?? []).filter(Boolean).map(m => [m!.key, m!])) as Record<string, NonNullable<Metafield>>;
}
const mp4 = (m?: NonNullable<Metafield>) => m?.reference?.sources?.find(x => x.mimeType === 'video/mp4')?.url ?? null;

function normalise(s: ShopStone): CatalogStone {
  const meta = metaMap(s);
  const single = s.variants.nodes.length === 1 ? s.variants.nodes[0] : null;
  const {stage} = classify(s.productType);
  const p = s.priceRange.minVariantPrice;
  return {
    id: s.id,
    handle: s.handle,
    title: s.title,
    stage: stage === 'all' ? s.productType : stage,
    variety: varietyFrom(meta.variety?.value, s.collections.nodes.map(c => c.handle)),
    bodyTone: parseBodyTone(meta.body_tone?.value),
    brightness: parseBrightness(meta.brightness?.value),
    colours: parseColours(meta.colours_present?.value),
    dimensions: meta.dimensions_mm?.value?.trim() || null,
    carats: meta.carat_weight?.value?.trim() || null,
    treatment: meta.treatment?.value?.trim() || null,
    origin: meta.origin?.value?.trim() || null,
    price: money(p.amount, p.currencyCode),
    image: s.featuredImage ? {url: s.featuredImage.url, alt: s.featuredImage.altText || s.title} : null,
    daylightVideo: mp4(meta.daylight_video),
    variantId: single?.availableForSale ? single.id : null,
    available: s.availableForSale && Boolean(single?.availableForSale),
  };
}

function detail(s: ShopDetail): StoneDetail {
  const meta = metaMap(s);
  const hand = meta.hand_scale_image?.reference?.image;
  return {
    ...normalise(s),
    description: s.description,
    images: s.images.nodes.map(i => ({url: i.url, alt: i.altText || s.title})),
    studioVideo: mp4(meta.studio_video),
    handScale: hand ? {url: hand.url, alt: hand.altText || `${s.title} held in hand for scale`} : null,
    grading: parseGrading({
      body_tone: meta.body_tone?.value,
      brightness: meta.brightness?.value,
      colours_present: meta.colours_present?.value,
      colour_description: meta.colour_description?.value,
    }),
  };
}

// Demo entries carry clearly marked test grading in the same raw shape Shopify returns,
// so the preview exercises the real parsing path.
const demoAsShop = ({testMeta, ...d}: (typeof demoStones)[number]): ShopDetail =>
  ({...d, metafields: Object.entries(testMeta ?? {}).map(([key, value]) => ({key, value}))});
const lockDemo = <T extends CatalogStone>(s: T): T => ({...s, available: false, variantId: null});

export type CatalogResult = {stones: CatalogStone[]; source: 'shopify' | 'demo' | 'offline'};

export async function getCatalog(): Promise<CatalogResult> {
  try {
    const data = await storefront<{products: {nodes: ShopStone[]}}>(listQuery, {search: SEARCH});
    if (data.products.nodes.length) return {stones: data.products.nodes.map(normalise), source: 'shopify'};
  } catch (e) {
    console.error('Stones catalog unavailable', e instanceof Error ? e.message : e);
  }
  // Preview deployments show the demonstration listings so the layout can be reviewed.
  if (await previewMode()) return {stones: demoStones.map(d => lockDemo(normalise(demoAsShop(d)))), source: 'demo'};
  return {stones: [], source: 'offline'};
}

export type DetailResult = {stone: StoneDetail; source: 'shopify' | 'demo'} | null;

export const getStone = cache(async (handle: string): Promise<DetailResult> => {
  if (!/^[a-z0-9][a-z0-9-]{0,120}$/.test(handle)) return null;
  if (await previewMode()) {
    const d = demoStones.find(x => x.handle === handle);
    if (d) return {stone: lockDemo(detail(demoAsShop(d))), source: 'demo'};
  }
  try {
    const data = await storefront<{product: ShopDetail | null}>(detailQuery, {handle});
    if (data.product) return {stone: detail(data.product), source: 'shopify'};
  } catch (e) {
    console.error('Stone unavailable', e instanceof Error ? e.message : e);
  }
  return null;
});
