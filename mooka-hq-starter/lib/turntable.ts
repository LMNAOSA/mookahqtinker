// ---- 02 HQ · What we're playing (was "On the turntable", renamed by Lee 2026-11-30) ------
// What each of the crew is listening to right now: ONE album per person (Lee, 2026-11-29),
// with a lean towards Australian bands we want to give a push. This is the only file to
// edit when someone changes their record.
//
// For each person:
//   artist / album  exactly as the release is titled. Leave both null for "Coming soon".
//   line            one short line about the record. Facts only, or the person's own words.
//   link            ONE universal link that opens in Spotify, Apple Music and the rest.
//                   Best: the band's own smart link (as below), or a song.link / album.link
//                   page (paste the Spotify or Apple Music album URL into https://song.link
//                   and copy the result). null shows "Link to come".
//   art             the album cover, square. Best saved (600 x 600 webp, under 80 KB) in
//                   public/compound/records/, e.g. '/compound/records/northlane-anemoia.webp'.
//                   null draws a plain lettered sleeve instead. It only loads when the
//                   record card is opened.
//   spotify         the Spotify link to play on the turntable: paste the album's
//                   open.spotify.com/album/... URL (a track URL works too). Spotify's own
//                   player loads only when the visitor taps Play. null hides the Play button.
//   apple           optional Apple Music embed link (embed.music.apple.com/...), offered as
//                   the alternative player. Copy it from Apple Music: Share > Embed, the src="...".
//   playing         optional note under the player, e.g. if it plays a single, not the album.

export type Spin = {
  who: string;
  artist: string | null;
  album: string | null;
  line: string | null;
  link: string | null;
  art: string | null;
  spotify: string | null;
  apple?: string | null;
  playing: string | null;
};

export const turntable = {
  // Lee, 2026-11-30: no explainer inside, just what each of the boys is listening to.
  tag: "WHAT WE'RE PLAYING",
  title: "What We're Playing",
  listen: 'Open in your music app',
  play: 'Play on the turntable',
  stop: 'Lift the needle',
  previewNote: "Plays through Spotify's or Apple Music's own player. Not signed in? You'll hear short previews.",
  useApple: 'Play in Apple Music instead',
  useSpotify: 'Play in Spotify instead',
  linkPending: 'Link to come',
  soon: 'Coming soon',
  spins: [
    {
      who: 'Lee',
      artist: 'Northlane',
      album: 'Anemoia',
      line: "The seventh album from Australian heavy band Northlane, released independently.",
      // The band's own smart link (from their album announcement): opens Spotify, Apple Music and the rest.
      link: 'https://northlane.bfan.link/anemoia',
      // The official cover, served from the band's smart-link page. TODO: save it to
      // public/compound/records/northlane-anemoia.webp and point art there, so it can't vanish.
      art: 'https://promotion-cover-images.cdn.bfan.link/cdn-cgi/image/width=480,height=480/https://promotion-cover-images.cdn.bfan.link/33106d07-ec5a-4d51-a645-7dd1599a167a',
      // The full album (links from Lee, 2026-11-30).
      spotify: 'https://open.spotify.com/album/7yMWsbfHNltTLoasYCbXBw',
      apple: 'https://embed.music.apple.com/au/album/anemoia/6796652471',
      playing: null,
    },
    // TODO (Mat): artist, album, a short line, the link and the cover.
    {who: 'Mat', artist: null, album: null, line: null, link: null, art: null, spotify: null, apple: null, playing: null},
    // TODO (Coz): artist, album, a short line, the link and the cover.
    {who: 'Coz', artist: null, album: null, line: null, link: null, art: null, spotify: null, apple: null, playing: null},
  ] as Spin[],
};
