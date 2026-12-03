import type {Metadata} from 'next';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {brandFontClass} from '../../lib/fonts';
import {GATE_API, GATE_COOKIE, gateEnabled, gateEnvironment, gatePasscode, gateTokenValid, safeNext} from '../../lib/gate';
import {PasscodeInput} from './PasscodeInput';
import './passcode.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Mooka Boys HQ | Passcode',
  robots: {index: false, follow: false},
};

const MESSAGES: Record<string, string> = {
  wrong: "That passcode didn't work. Tap Show to check what you typed, then try again.",
  locked: 'Too many tries from this connection. Wait 15 minutes, then try again.',
};

// Names the Vercel environment that is missing SITE_PASSCODE, so the fix is obvious.
function unsetMessage(): string {
  const env = gateEnvironment();
  const where = env === 'preview' ? 'Preview' : env === 'production' ? 'Production' : env;
  return `This deployment has no passcode set yet, so nothing typed here can open it. In Vercel, add SITE_PASSCODE for ${where}, then redeploy.`;
}

type Props = {searchParams: Promise<{next?: string | string[]; e?: string | string[]}>};

export default async function PasscodePage({searchParams}: Props) {
  const params = await searchParams;
  const next = safeNext(Array.isArray(params.next) ? params.next[0] : params.next);

  if (!gateEnabled()) redirect(next);
  const passcode = gatePasscode();
  const jar = await cookies();
  if (await gateTokenValid(jar.get(GATE_COOKIE)?.value, passcode)) redirect(next);

  // The field is never locked: if the passcode is missing, the page says so in words instead.
  const errorKey = Array.isArray(params.e) ? params.e[0] : params.e;
  const message = !passcode ? unsetMessage() : errorKey ? MESSAGES[errorKey] : undefined;

  return (
    <div className={brandFontClass}>
      <main className="gate">
        <section className="gate__panel" aria-labelledby="gate-title">
          <img className="gate__mark" src="/assets/approved-m.png" alt="" width={48} height={53} />
          <p className="gate__label">Andamooka · South Australia</p>
          <h1 id="gate-title" className="gate__title">Mooka Boys HQ</h1>
          <p className="gate__body">
            The compound is open to invited guests only for now. If we&apos;ve sent you the passcode, type it in below.
          </p>

          <form className="gate__form" method="post" action={GATE_API}>
            <input type="hidden" name="next" value={next} />
            <label className="gate__field-label" htmlFor="gate-passcode">Passcode</label>
            <PasscodeInput describedBy={message ? 'gate-message' : undefined} />
            {message && (
              <p id="gate-message" className="gate__message" role="alert">{message}</p>
            )}
            <button className="gate__button" type="submit">Enter the compound</button>
          </form>

          <p className="gate__foot">
            Trade enquiries: <a href="mailto:opalparcels@mookaboys.com.au">opalparcels@mookaboys.com.au</a>
          </p>
        </section>
      </main>
    </div>
  );
}
