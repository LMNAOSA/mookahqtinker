// Engine A: every piece of copy and media the compound rooms show, following
// the Mooka Boys brand and content brief. Never invent mine shaft names, dates
// or quotes here. Unknown parcels are "Diagnostic Eromanga Basin Attribution".

export type RoomId = 'workshop' | 'hq' | 'shed' | 'signup' | 'opal-showroom';

export type Pin = {
  id: RoomId;
  number: string;
  label: string;
  /** Short name for the mobile room bar. */
  short: string;
  /** Position on the compound photograph, 0..1 from the top-left corner. */
  x: number;
  y: number;
  /** Depth-map value under the pin (0 sky .. 1 nearest ground), sampled from compound-depth.jpg. */
  depth: number;
  /** Always-visible compact tag on the crosshair. */
  tag: string;
  /** uFocusBlur target while this room is open. */
  focus: number;
  /** Show "Coming soon" under the tag: nothing behind the node yet. */
  soon?: boolean;
};

export const pins: readonly Pin[] = [
  {id: 'workshop', number: '01', label: 'THE WORKSHOP', tag: 'WORKSHOP', short: 'Workshop', x: 0.17, y: 0.44, depth: 0.3, focus: 1},
  {id: 'hq', number: '02', label: 'MOOKA BOYS HQ', tag: 'HQ', short: 'HQ', x: 0.5, y: 0.44, depth: 0.2, focus: 1},
  {id: 'shed', number: '03', label: 'THE SHED', tag: 'SHED', short: 'Shed', x: 0.84, y: 0.44, depth: 0.25, focus: 1},
  // Lee, 2026-11-30: the fire pit node is replaced, for now, by "Sign up free". Signing up will
  // let visitors yarn with Mat and Coz here. It sits on the coal bed (62% across, 78% down).
  {id: 'signup', number: '04', label: 'SIGN UP FREE', tag: 'SIGN UP FREE', short: 'Sign up free', x: 0.622, y: 0.778, depth: 0.74, focus: 0.25, soon: true},
  {id: 'opal-showroom', number: '05', label: 'OPAL SHOWROOM', tag: 'OPAL', short: 'Opal Showroom', x: 0.14, y: 0.76, depth: 0.73, focus: 0},
];

export const SHOP_HREF = '/stones';

// ---- 01 Workshop: The Cutting Bench -----------------------------------------

export const workshop = {
  stamp: '01 · THE WORKSHOP',
  headline: 'The Cutting Bench',
  subhead: 'Andamooka Rough to Finished Cabochon',
  intro: 'Every stone is cut here on two Highland Park cabbing machines running diamond resin wheels.',
  visual: {src: '/assets/workshop.webp', alt: 'The Mooka Boys workshop bench with the Highland Park cabbing machines'},
  /** Optional showcase clip. Loaded only when the Workshop opens. */
  video: null as string | null,
  machines: [
    {model: 'CB6V', size: '6-inch', wheels: '6 × 6-inch diamond resin wheels', motor: '½ HP brushless DC motor, variable speed'},
    {model: 'CB8V', size: '8-inch', wheels: '6 × 8-inch diamond resin wheels', motor: '1 HP motor, variable speed'},
  ],
  stages: [
    {n: '01', title: 'Trim', text: 'Matrix slabs are trimmed to the colour bar.'},
    {n: '02', title: 'Shape', text: 'The dome is shaped on coarse steel-bonded diamond wheels.'},
    {n: '03', title: 'Pre-polish', text: 'Scratches are taken out on the resin wheels.'},
    {n: '04', title: 'Polish', text: 'A final cerium oxide pass brings the high-gloss finish.'},
  ],
  cta: {label: 'View Cut Stones in Showroom →', href: SHOP_HREF},
};

// Lee, 2026-11-30: field dispatches and trade parcels are gone from the compound
// (HQ, the Workshop and the wall screen). Don't bring them back.

// ---- Sign up free (Lee, 2026-11-30) ------------------------------------------------
// Signing up will let visitors do more on the site: yarn with Mat and Coz at the fire
// pit, vote on the beer collab name, and so on. There is no account system yet, so every
// sign-up node opens this card, which says so plainly.
// TODO: wire to the account system once it exists (and its privacy notice and consent).

export const signup = {
  tag: 'SIGN UP FREE',
  stamp: 'MOOKA BOYS · MEMBERS',
  title: 'Sign Up Free',
  text: 'Sign up free and you can do more around the compound: yarn with Mat and Coz at the fire pit, and pick the name for our beer collab.',
  pending: 'Sign-up coming soon',
};

// ---- 03 The Shed: Living Pioneer Ledger ----------------------------------------

export type LedgerEntry = {
  id: string;
  stamp: string;
  title: string;
  text: string;
  margin: string;
  /** Muted looping portrait clip, fetched only when the Shed opens. */
  video: string;
  /** Static portrait shown if the clip is missing. */
  still?: string;
  caption: string;
};

export const shed = {
  stamp: '03 · THE SHED',
  headline: 'The Living Pioneer Ledger',
  intro: "An archival ledger of Andamooka's early hand-miners, who worked half-dugouts with windlass and pick through quartzite conglomerate.",
  link: {label: 'Inspect Stones from This Horizon →', href: SHOP_HREF},
};

// pioneer-01 and -02 are compressed web copies (~0.5 MB, 720p, no audio) of
// MinnieBerrington.mp4 (pioneer-02 was a non-real image and is removed). Plates 02 to 05 show the paper
// fallback until pioneer-03.mp4 to pioneer-05.mp4 are uploaded.
export const ledger: readonly LedgerEntry[] = [
  {
    id: 'pioneer-01',
    stamp: 'PIONEERS · ANDAMOOKA FIELD',
    title: 'The Half-Dugout',
    text: 'Early miners dug their homes half into the ground and roofed them over. The earth walls kept the inside cooler through the summer heat and warmer on cold desert nights.',
    margin: 'cool by day, warm by night',
    video: '/pioneer/pioneer-01.mp4',
    // TODO: Replace title/caption with exact pioneer portrait details
    caption: 'Portrait clip: Minnie Berrington',
  },
  {
    id: 'pioneer-02',
    stamp: 'ARCHIVE PLATE 02 · ANDAMOOKA FIELD',
    title: 'Windlass and Pick',
    text: 'Shafts were sunk by hand. One miner worked the pick at the bottom while a partner wound the spoil up in a bucket on a hand windlass.',
    margin: 'one below, one on the handle',
    // The earlier Jim Shaw image and clip were not real photographs (Lee, 2026-11-25), so they are removed.
    // Until a real photograph is supplied the frame is blank and this plate shows the paper fallback.
    video: '/pioneer/pioneer-02.mp4',
    // TODO: Add a real photograph of Jim Shaw, then restore the portrait clip and still.
    caption: 'Photograph to come',
  },
  {
    id: 'pioneer-03',
    stamp: 'ARCHIVE PLATE 03 · ANDAMOOKA FIELD',
    title: 'Through the Kopi',
    text: 'Below the surface the shaft passed through kopi, the pale, soft gypsum-rich layer that marks the ground above the opal level.',
    margin: 'pale ground first',
    video: '/pioneer/pioneer-03.mp4',
    // TODO: Replace title/caption with exact pioneer portrait details
    caption: 'Portrait to be supplied',
  },
  {
    id: 'pioneer-04',
    stamp: 'ARCHIVE PLATE 04 · ANDAMOOKA FIELD',
    title: 'The "Concrete" Band',
    text: 'Deeper down, miners hit a hard quartzite boulder band they called "concrete". Breaking through it by hand was the slowest part of sinking a shaft.',
    margin: 'the slow part',
    video: '/pioneer/pioneer-04.mp4',
    // TODO: Replace title/caption with exact pioneer portrait details
    caption: 'Portrait to be supplied',
  },
  {
    id: 'pioneer-05',
    stamp: 'ARCHIVE PLATE 05 · ANDAMOOKA FIELD',
    title: 'Sorting by Hand',
    text: 'Opal dirt was hand-sorted underground by candlelight and again at the surface in sunlight, turning each piece to look for the flash of colour.',
    margin: 'turn it to the light',
    video: '/pioneer/pioneer-05.mp4',
    // TODO: Replace title/caption with exact pioneer portrait details
    caption: 'Portrait to be supplied',
  },
];

// ---- 04 The Fire Pit: The Yarn -------------------------------------------------
// The fire pit node is off for now (Lee, 2026-11-30): the yard shows "Sign up free" in its
// place. FirePitDock and these tracks are kept so it can come back.

export type Yarn = {title: string; kind: string; duration: string; src: string};

export const firePit = {
  stamp: '04 · THE FIRE PIT',
  headline: 'The Yarn · Around the Fire Pit',
  // TODO: upload the recordings to these paths. Missing files show as "Recording to come".
  tracks: [
    {title: '01 · Dusk Across the Gibber Plain', kind: 'Ambient Field Recording', duration: '02:14', src: '/yarns/01-dusk-across-the-gibber-plain.mp3'},
    {title: '02 · Reading the Bulldog Shale Floor', kind: "Miner's Yarn", duration: '03:40', src: '/yarns/02-reading-the-bulldog-shale-floor.mp3'},
    {title: '03 · Why Matrix Opal Splits Opinions', kind: 'Bench Talk', duration: '04:12', src: '/yarns/03-why-matrix-opal-splits-opinions.mp3'},
  ] as readonly Yarn[],
};

// ---- Close-up rooms: the Workshop and Shed interiors ------------------------------
// Opening 01 or 03 pushes from the yard into the close-up plate. Each hotspot sits
// on a real object in the photograph (x, y are 0..1 from the plate's top-left,
// measured on media-originals/rooms/*.jpg) and opens one artifact card.

export type CloseupCard =
  | {kind: 'machine'; model: 'CB6V' | 'CB8V'}
  | {kind: 'stages'}
  | {kind: 'kit'}
  | {kind: 'uv'}
  | {kind: 'treatment'}
  | {kind: 'hq-screen'}
  | {kind: 'hq-music'}
  | {kind: 'hq-fridge'}
  | {kind: 'brewing'}
  | {kind: 'signup'}
  | {kind: 'hq-partners'}
  | {kind: 'map'}
  | {kind: 'huts'}
  | {kind: 'plate'; entry: string};

export type CloseupSpot = {
  id: string;
  x: number;
  y: number;
  /** Short mono tag beside the crosshair, and the mobile hotspot bar label. */
  tag: string;
  /** Accessible name. */
  label: string;
  card: CloseupCard;
  /** Put the tag on the left of the crosshair (defaults to the right third of the plate). */
  flip?: boolean;
  /** Show "Coming soon" under the tag. Lee, 2026-11-30: only on nodes with nothing behind them
   *  yet. A node that already works (the screen, the turntable, the cards) goes without it. */
  soon?: boolean;
};

export type CloseupScene = {
  id: 'workshop' | 'shed' | 'hq' | 'fridge';
  /** The room's name, set at the top left like the yard's MOOKA BOYS HQ wordmark. */
  name: string;
  title: string;
  /** Plate width / height. */
  aspect: number;
  src: {w1600: string; w2560: string};
  alt: string;
  /** Wording of the chip that puts a card down again. */
  backToRoom: string;
  /** Wording of the chip that leaves the room (defaults to "Back to the yard"). */
  leaveLabel?: string;
  /** The plate has no dusk or night versions: show it as it is at every hour. */
  oneLight?: boolean;
  spots: readonly CloseupSpot[];
  /** A monitor in the plate whose screen cycles through still images (x, y, w, h are 0..1 of the plate, rot in degrees). */
  screens?: readonly {id: string; x: number; y: number; w: number; h: number; rot?: number; images: readonly string[]}[];
  /** The HQ wall screen's glass (0..1 of the plate): it powers on and opens the HQ home panel. */
  tv?: {x: number; y: number; w: number; h: number};
};

export const workshopScene: CloseupScene = {
  id: 'workshop',
  name: 'THE WORKSHOP',
  title: workshop.headline,
  aspect: 3584 / 2016,
  src: {w1600: '/compound/rooms/workshop-1600.webp', w2560: '/compound/rooms/workshop-2560.webp'},
  alt: 'Inside the Mooka Boys workshop: two Highland Park cabbing arbors on the timber bench, a whiteboard, the fluorescence research box with its camera feed on a wall monitor above it, and the small vacuum chamber in the matrix treatment corner',
  backToRoom: 'Back to the workshop',
  // The wall monitor above the fluorescence box shows the camera feed, cycling through the UV photographs.
  screens: [
    {id: 'uv-feed', x: 0.4686, y: 0.2211, w: 0.0932, h: 0.123, rot: 2.2, images: ['/compound/uv/uv-1.webp', '/compound/uv/uv-2.webp', '/compound/uv/uv-3.webp']},
  ],
  spots: [
    {id: 'cb8v', x: 0.18, y: 0.44, tag: 'CB8V ARBOR', label: 'Highland Park CB8V cabbing arbor', card: {kind: 'machine', model: 'CB8V'}},
    {id: 'cb6v', x: 0.375, y: 0.45, tag: 'CB6V ARBOR', label: 'Highland Park CB6V cabbing arbor', card: {kind: 'machine', model: 'CB6V'}},
    {id: 'stages', x: 0.634, y: 0.29, tag: 'FOUR STAGES', label: 'The whiteboard: rough to cabochon in four stages', card: {kind: 'stages'}},
    {id: 'uv', x: 0.52, y: 0.44, tag: 'FLUORESCENCE RESEARCH', label: 'Fluorescence research: the imaging box and its camera feed', card: {kind: 'uv'}},
    {id: 'treatment', x: 0.845, y: 0.45, tag: 'TREATMENT', label: 'Matrix treatment: the mask and the vacuum chamber', card: {kind: 'treatment'}},
  ],
};

export const workshopCards = {
  uv: {
    stamp: 'FLUORESCENCE RESEARCH · UV IMAGING',
    title: 'Opal Under 365 nm',
    text: 'Opal glows under long-wave UV at 365 nm. Every sample goes into the glass-fronted imaging box. A camera at the top of the box looks down at the stone, and its feed shows on the wall monitor, which cycles through the UV photographs.',
    images: [
      {src: '/compound/uv/uv-1.webp', alt: 'Opal sample fluorescing under 365 nm UV'},
      {src: '/compound/uv/uv-2.webp', alt: 'Opal sample fluorescing under 365 nm UV'},
      {src: '/compound/uv/uv-3.webp', alt: 'Opal sample fluorescing under 365 nm UV'},
    ],
  },
  treatment: {
    stamp: 'TREATMENT CORNER · MATRIX EDUCATION',
    title: 'How Matrix Opal Is Treated',
    text: "Mat's acid-treatment mask hangs beside the small vacuum chamber on the corner bench. Some rainbow and concrete matrix opal is treated, and the treatment is always named on the label.",
    label: 'Natural Host · Carbonized Matrix — Disclosed',
  },
  stages: {
    stamp: 'ON THE WHITEBOARD',
    title: 'Rough to Cabochon in Four Stages',
  },
};

export const shedScene: CloseupScene = {
  id: 'shed',
  name: 'THE SHED',
  title: shed.headline,
  aspect: 3584 / 2016,
  src: {w1600: '/compound/rooms/shed-1600.webp', w2560: '/compound/rooms/shed-2560.webp'},
  alt: 'Inside the Shed: framed pictures of Mat at his Lunatic field mine, an Andamooka tourism map, the miners\' huts, an empty frame waiting for a photograph of Jim Shaw and Minnie Berrington, with hand tools on the walls and lanterns on the shelf',
  backToRoom: 'Back to the shed',
  // The five framed pictures, left to right: Mat at Lunatic field (picture only, no node:
  // Lee, 2026-11-30), the tourism map, the miners' huts, Jim Shaw (plate 02) and Minnie
  // Berrington (plate 01). Plates 03
  // to 05 sit on the left tool wall, the lantern and the pick wall until their clips arrive.
  // The Makita breakers (MAK 1 to 3) hang on the left wall in the old plate 03 spot; one hook is empty.
  spots: [
    {id: 'kit', x: 0.124, y: 0.35, tag: 'MINING KIT', label: 'The Makita breakers on the left wall', card: {kind: 'kit'}},
    {id: 'plate-03', x: 0.09, y: 0.5, tag: 'PLATE 03', label: 'Archive plate 03', card: {kind: 'plate', entry: 'pioneer-03'}, flip: true},
    {id: 'map', x: 0.336, y: 0.412, tag: 'TOURISM MAP', label: 'Andamooka tourism map, to download', card: {kind: 'map'}, soon: true},
    {id: 'plate-05', x: 0.444, y: 0.273, tag: 'PLATE 05', label: 'Archive plate 05', card: {kind: 'plate', entry: 'pioneer-05'}},
    {id: 'huts', x: 0.48, y: 0.38, tag: "MINERS' HUTS", label: "The miners' huts: Andamooka history", card: {kind: 'huts'}},
    {id: 'plate-02', x: 0.6, y: 0.45, tag: 'JIM SHAW', label: 'Jim Shaw: archive plate 02, photograph to come', card: {kind: 'plate', entry: 'pioneer-02'}},
    {id: 'pioneers', x: 0.74, y: 0.37, tag: 'PIONEERS', label: 'Pioneers: Minnie Berrington', card: {kind: 'plate', entry: 'pioneer-01'}},
    {id: 'plate-04', x: 0.92, y: 0.27, tag: 'PLATE 04', label: 'Archive plate 04', card: {kind: 'plate', entry: 'pioneer-04'}},
  ],
};

export const shedCards = {
  kit: {
    stamp: 'LEFT WALL · THE MINING KIT',
    title: 'Before the Bench, the Ground',
    text: 'A stone only reaches the wheels once it is out of the ground. That means getting down through the bleached kopi and the hard "concrete" boulder band to the Bulldog Shale floor, where the opal formed. The early miners did it with a pick and a windlass. Today the Makita breakers do the heavy work, and they live here with the rest of the mining kit.',
    ledger: 'Read the Pioneer Ledger',
    // The art shows MAK 1 and MAK 3 on the wall with the middle hook empty. The note stands for Mat or Coz
    // having gone out to the field alone. TODO: randomise which breaker is out once the three are separate sprites.
    note: "Taken MAK 2, at Horse Paddock. Coz/Mat",
    noteLabel: 'Note on the wall',
  },
  map: {
    stamp: 'ON THE WALL · VISITOR MAP',
    title: 'Andamooka Tourism Map',
    text: 'A map of Andamooka for visitors, to download and take with you.',
    // TODO: Put the map at public/downloads/andamooka-tourism-map.pdf, then set file to
    // '/downloads/andamooka-tourism-map.pdf'. Until then the card shows "Map download to come".
    file: null as string | null,
    download: 'Download the Andamooka Map',
    pending: 'Map download to come',
  },
  huts: {
    stamp: "ARCHIVE · THE MINERS' HUTS",
    title: "The Miners' Huts",
    text: "Andamooka's early hand-miners, men and women, lived in half-dugouts, sank shafts by windlass and pick through iron-hard quartzite conglomerate, and read the ground long before modern machinery.",
    ledger: 'Open the Pioneer Ledger',
  },
};


// ---- 02 HQ close-up -----------------------------------------------------------------
// The veranda plate. Positions are 0..1 on media-originals/rooms/hq.jpg.
export const hqScene: CloseupScene = {
  id: 'hq',
  name: 'MOOKA BOYS HQ',
  title: 'Mooka Boys HQ',
  aspect: 3584 / 2016,
  src: {w1600: '/compound/rooms/hq-1600.webp', w2560: '/compound/rooms/hq-2560.webp'},
  alt: 'The Mooka Boys HQ veranda: a huge screen on the back wall between two wall fans, family couches with throws and cushions on layered rugs, an old fridge, a turntable with speakers and a pickaxe leaning on the post',
  backToRoom: 'Back to HQ',
  // The whole wall screen, bezel included, measured on media-originals/rooms/hq.jpg (3584 x 2016):
  // outer edge x 1293-2449, y 383-1042 (glass x 1311-2435, y 394-1029). The overlay covers the plate's
  // own bezel and draws its own, so the plate's bright bezel edge can't show round it (Lee, 2026-11-30).
  tv: {x: 1293 / 3584, y: 383 / 2016, w: 1156 / 3584, h: 659 / 2016},
  spots: [
    {id: 'screen', x: 0.52, y: 0.535, tag: 'HQ HOME', label: 'The big screen: the Mooka Boys HQ home panel', card: {kind: 'hq-screen'}},
    // The old fridge, far left (x 0.03 to 0.135 of the plate). Lee, 2026-12-02: it opens full screen like
    // the rooms (fridgeScene below), with one node on the beer that opens the brewing sign-up.
    {id: 'fridge', x: 0.083, y: 0.5, tag: "WHAT'S IN THE FRIDGE?", label: "What's in the fridge? The beer collab", card: {kind: 'hq-fridge'}},
    {id: 'table', x: 0.55, y: 0.66, tag: 'PARTNERS', label: 'The coffee table: partners', card: {kind: 'hq-partners'}},
    {id: 'records', x: 0.87, y: 0.52, tag: "WHAT WE'RE PLAYING", label: "The turntable: what we're playing", card: {kind: 'hq-music'}, flip: true},
  ],
};

// ---- HQ · the fridge, full screen ----------------------------------------------------
// Lee, 2026-12-02: the fridge opens full screen like the rooms, with one glowing node on the beer.
// Plate generated in Lee's OpenArt account (GPT Image 2.6) from the HQ fridge; master is
// media-originals/rooms/fridge.jpg (3584 x 2016). It has no dusk or night versions yet.
export const fridgeScene: CloseupScene = {
  id: 'fridge',
  name: "WHAT'S IN THE FRIDGE?",
  title: "What's in the fridge",
  aspect: 3584 / 2016,
  src: {w1600: '/compound/rooms/fridge-1600.webp', w2560: '/compound/rooms/fridge-2560.webp'},
  alt: "The HQ's old cream fridge standing open in the late sun: three 4-packs of Mooka Boys cans (Horse Paddock Hazy IPA in orange, Lunatic Lager in yellow, Level Dark Ale in black), Farmers Union Iced Coffee, UHT milk, Cottee's Lemon Crush, spring water, soda water and tubes of aloe vera",
  backToRoom: 'Back to the fridge',
  leaveLabel: 'Back to HQ',
  oneLight: true,
  spots: [
    // The middle of the beer shelf (the Lunatic Lager pack), x 0.46 y 0.60 of the plate.
    {id: 'beer', x: 0.462, y: 0.6, tag: 'NAME OUR FIRST BEER', label: 'Name our first beer: Mooka Boys Brewing, sign up free', card: {kind: 'brewing'}},
  ],
};

// ---- Affiliates (Lee, 2026-11-30) ------------------------------------------------------
// The links and the code are Lee's own. Meshy stays a name until its link arrives.
// Keep the disclosure beside every affiliate link or code: Australian consumer law
// expects a paid relationship to be made clear.
export type PartnerCode = {value: string; offer: string; /** Where to use it. A plain link: no tracking parameters. */ href?: string; site?: string};
export type Partner = {name: string; role: string; logo?: string; link?: HqLink; code?: PartnerCode};
export const affiliates = {
  elevenlabs: {href: 'https://try.elevenlabs.io/ne8vc5l80xyz', logo: '/compound/hq/partners/elevenlabs.svg'},
  runway: {code: {value: 'MookaBoys25', offer: '25% off', href: 'https://runwayml.com', site: 'Runway'}, logo: '/compound/hq/partners/runway.svg'},
  /** Lee: the site was made with a mix of the two. Kept general on purpose. */
  credit: 'Parts of this site were made with ElevenLabs and Runway.',
  disclosure: 'Affiliate link and code: we may earn a commission if you sign up through them, at no extra cost to you.',
};

export const hqCards = {
  screen: {
    stamp: 'ON THE SCREEN · BROADCAST & LIVE',
    title: 'Outback Opal Hunters, and Live Events',
    text: "The big screen plays the Mooka Boys playlist from Discovery Channel's Outback Opal Hunters, and goes live for events.",
    // TODO: Lee to send the YouTube playlist URL; until then the card shows "Playlist to come".
    href: null as string | null,
    link: 'Watch the playlist',
    pending: 'Playlist to come',
  },
  // The records card (on the turntable) lives in lib/turntable.ts.
  partners: {
    stamp: 'AT THE TABLE · PARTNERS & CONTACT',
    title: 'Who Backs the Bench',
    partners: [
      {name: 'Highland Park', role: 'Lapidary machines partner'},
      {name: 'Flatlap', role: 'Lapidary supplies and consumables partner'},
      {name: 'Teraglo', role: 'Scientific partner'},
      // Lee: affiliate sponsors. Meshy has no link yet.
      {name: 'ElevenLabs', role: 'Affiliate sponsor', logo: affiliates.elevenlabs.logo, link: {label: 'Try ElevenLabs', href: affiliates.elevenlabs.href, sponsored: true}},
      {name: 'Meshy', role: 'Affiliate sponsor'},
      {name: 'Runway', role: 'Affiliate sponsor', logo: affiliates.runway.logo, code: affiliates.runway.code},
    ] as Partner[],
    // TODO: Lee to send the sponsorship, partnership, research and media emails.
    contactTitle: 'GET IN TOUCH',
    pending: 'Sponsorship, partnership, research and media contacts to come',
  },
  // Lee, 2026-11-30: tapping the beer opens the brewing sign-up, where signed-up visitors will pick the name.
  fridge: {
    brewing: {
      stamp: 'MOOKA BOYS BREWING',
      title: 'Sign Up Free',
      text: 'Sign up free to pick the name for our first beer: Horse Paddock Hazy IPA, Lunatic Lager or Level Dark Ale.',
    },
  },
};

// ---- Socials (Lee, 2026-11-30) ---------------------------------------------------------
// Each with its official mark. Links from Lee, 2026-11-30, with the share-tracking
// parameters taken off (?_r, _t, mibextid). A null href shows a "Coming soon" button.
// Cameo is left out for now (Lee: "don't worry about Cameo for now").
export type SocialId = 'tiktok' | 'facebook' | 'youtube' | 'cameo' | 'instagram';
export const socials: readonly {id: SocialId; name: string; href: string | null}[] = [
  {id: 'tiktok', name: 'TikTok', href: 'https://www.tiktok.com/@mookaboys'},
  {id: 'facebook', name: 'Facebook', href: 'https://www.facebook.com/share/1FtG75dQow/'},
  {id: 'youtube', name: 'YouTube', href: 'https://www.youtube.com/@mookaboys'},
  {id: 'instagram', name: 'Instagram', href: 'https://www.instagram.com/mookaboysmining/'},
  // {id: 'cameo', name: 'Cameo', href: null},
];

// ---- 02 HQ home: the wall screen ----------------------------------------------------
// The panel the big screen opens, laid out like a TV home screen: a row of tiles,
// with the chosen tile's detail above it. Only real, supplied content goes here;
// every other channel says "Coming soon." (Lee, 2026-11-29). A link whose href is
// null shows its "pending" wording instead.
// TODO (Lee): playlist URL, live events, the boys' profiles, news, media, the
// sponsorship / partnership / research / media emails and the social links.

export type HqLink = {label: string; href: string | null; pending?: string; /** An affiliate link: rel="sponsored". */ sponsored?: boolean};
export type HqTileId = 'tv' | 'live' | 'boys' | 'news' | 'media' | 'partners' | 'made' | 'contact' | 'socials' | 'showroom';
export type HqTile = {
  id: HqTileId;
  /** Tile name, also the detail heading. */
  title: string;
  /** Small caps line above the detail heading. */
  kicker: string;
  /** A plate already on the site, shown behind the detail (fetched only when the tile is chosen). */
  art: string;
  text: string;
  /** Named rows (partners, contacts, socials), each with an optional link. */
  rows?: readonly {name: string; role?: string; logo?: string; link?: HqLink; code?: PartnerCode}[];
  links?: readonly HqLink[];
  /** Small print under the detail, such as the affiliate disclosure. */
  note?: string;
  /** Show the social channels, with their marks and buttons. */
  socials?: boolean;
};

/** The yard photograph the compound stage already loads (SCENE_SRC), so it costs nothing extra.
 *  It is the default wallpaper; tiles tied to a room use that room's plate. */
const YARD = '/compound/scene/compound-master-2560.webp';
/** Lee, 2026-11-29: channels without real content say only this. */
const SOON = 'Coming soon.';

export const hqHome = {
  title: 'MOOKA BOYS HQ',
  /** Lines the screen cycles while it waits to be opened. */
  ticker: [
    'PARTNERS · HIGHLAND PARK · FLATLAP · TERAGLO',
    'AFFILIATE SPONSORS · ELEVENLABS · MESHY · RUNWAY',
    'RUNWAY · CODE MOOKABOYS25 · 25% OFF',
    'FOLLOW THE CREW · TIKTOK · FACEBOOK · YOUTUBE · INSTAGRAM',
  ],
  tiles: [
    {id: 'tv', art: YARD, title: 'Mooka Boys TV', kicker: 'On the screen', text: SOON},
    {id: 'live', art: YARD, title: 'Live Events', kicker: 'Live from the yard', text: SOON},
    {id: 'boys', art: '/compound/rooms/shed-1600.webp', title: 'Meet the Boys', kicker: 'The crew', text: SOON},
    {id: 'news', art: YARD, title: 'News', kicker: 'From the yard', text: SOON},
    {id: 'media', art: '/compound/rooms/shed-1600.webp', title: 'Media', kicker: 'Broadcast and press', text: SOON},
    {
      id: 'partners',
      art: '/compound/rooms/workshop-1600.webp',
      title: 'Partners',
      kicker: 'Who backs the bench',
      text: 'The companies behind the machines, the supplies and the science, and our affiliate sponsors.',
      rows: hqCards.partners.partners,
      note: affiliates.disclosure,
    },
    {
      id: 'made',
      art: YARD,
      title: 'Made With',
      kicker: 'How we built this site',
      text: `${affiliates.credit} Try them through our links and you back the bench too.`,
      rows: hqCards.partners.partners.filter(x => x.name === 'ElevenLabs' || x.name === 'Runway').map(x => ({...x, role: undefined})),
      note: affiliates.disclosure,
    },
    // The only known address was the trade parcels one, which Lee asked to remove (2026-11-30).
    {id: 'contact', art: YARD, title: 'Contact', kicker: 'Get in touch', text: 'Email contacts coming soon. Until then, find the crew here.', socials: true},
    {id: 'socials', art: YARD, title: 'Socials', kicker: 'Follow the crew', text: 'TikTok, Facebook, YouTube and Instagram.', socials: true},
    {
      id: 'showroom',
      art: '/stones/hall/hall-1600.webp',
      title: 'Opal Showroom',
      kicker: 'Below the dugout',
      text: 'The glass case: choose by opal type, body tone, brightness and colour.',
      links: [{label: 'Enter the Opal Showroom', href: SHOP_HREF}],
    },
  ] satisfies readonly HqTile[] as readonly HqTile[],
};

export const strata = {
  stamp: 'ANDAMOOKA FIELD · FROM ABOVE',
  title: 'Reading the Ground',
  layers: [
    {depth: '0.0m', name: 'Red Gibber Surface', text: 'Wind-scoured desert pavement of iron-stained silcrete pebbles.'},
    {depth: 'BELOW', name: 'Bleached Kopi Overburden', text: 'Weathered white-to-cream sandy claystone that held soluble silica.'},
    {depth: 'DEEPER', name: 'The "Concrete" Boulder Band', text: 'Tight conglomerate of rounded quartzite, shale and limestone cobbles.'},
    {depth: 'FLOOR', name: 'Bulldog Shale Floor', text: 'Impermeable grey-brown marine mudstone where silica water pooled and formed opal.'},
  ],
  margin: 'the opal sits on the shale',
};
