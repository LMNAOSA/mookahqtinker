import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { SiteIntro } from '../components/SiteIntro';
import '../components/site-intro.css';
import './immersive-hq.css';
import '../components/spatial-nav.css';
import '../components/mooka-header.css';
import { SITE_URL } from '../lib/site';

const gtmId = 'GTM-TS4MP4JN';
// Impact affiliate tracking (Lee, 2026-11-30). Loaded after the page is interactive so
// it never delays first paint, and only in production, like GTM.
const impactBootstrap = `(function(i,m,p,a,c,t){c.ire_o=p;c[p]=c[p]||function(){(c[p].a=c[p].a||[]).push(arguments)};t=a.createElement(m);var z=a.getElementsByTagName(m)[0];t.async=1;t.src=i;z.parentNode.insertBefore(t,z)})('https://utt.impactcdn.com/P-A8352876-44d4-400b-987b-9b03c105b0841.js','script','impactStat',document,window);impactStat('transformLinks');impactStat('trackImpression');`;
const gtmBootstrap = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Mooka Boys HQ | Andamooka, South Australia',
  description: 'Mooka Boys HQ in Andamooka: opal sales, the workshop, the shed and the fire pit.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Keep preview and local visits out of production analytics.
  const analyticsEnabled = process.env.VERCEL_ENV === 'production';

  return (
    <html lang="en-AU">
      {analyticsEnabled && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: gtmBootstrap }} />
        </head>
      )}
      <body>
        {analyticsEnabled && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              title="Google Tag Manager"
              height={0}
              width={0}
              hidden
            />
          </noscript>
        )}
        <SiteIntro />
        {children}
        {analyticsEnabled && <Script id="impact-utt" strategy="afterInteractive">{impactBootstrap}</Script>}
      </body>
    </html>
  );
}
