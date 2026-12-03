import type {Metadata} from 'next';
import {cookies} from 'next/headers';
import {notFound, redirect} from 'next/navigation';
import {brandFontClass} from '../../../lib/fonts';
import {GATE_API, GATE_COOKIE, gateEnabled, gateEnvironment, gatePasscode, gateProfile, gateTokenValid, safeNext} from '../../../lib/gate';
import {PasscodeInput} from '../PasscodeInput';
import '../passcode.css';

// A named sign-in page (/passcode/<id>), the same panel as the passcode gate with a
// username and password instead of the shared passcode. Profiles live in lib/gate.ts.

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Mooka Boys HQ | Sign in',
  robots: {index: false, follow: false},
};

const MESSAGES: Record<string, string> = {
  wrong: "That username or password didn't work. Tap Show to check the password, then try again.",
  locked: 'Too many tries from this connection. Wait 15 minutes, then try again.',
};

function unsetMessage(): string {
  const env = gateEnvironment();
  const where = env === 'preview' ? 'Preview' : env === 'production' ? 'Production' : env;
  return `This deployment has no passcode set yet, so sign-in is closed. In Vercel, add SITE_PASSCODE for ${where}, then redeploy.`;
}

type Props = {
  params: Promise<{profile: string}>;
  searchParams: Promise<{next?: string | string[]; e?: string | string[]}>;
};

export default async function ProfileSignInPage({params, searchParams}: Props) {
  const profile = gateProfile((await params).profile);
  if (!profile) notFound();

  const query = await searchParams;
  const next = safeNext(Array.isArray(query.next) ? query.next[0] : query.next);

  if (!gateEnabled()) redirect(next);
  const passcode = gatePasscode();
  const jar = await cookies();
  if (await gateTokenValid(jar.get(GATE_COOKIE)?.value, passcode)) redirect(next);

  const errorKey = Array.isArray(query.e) ? query.e[0] : query.e;
  const message = !passcode ? unsetMessage() : errorKey ? MESSAGES[errorKey] : undefined;

  return (
    <div className={brandFontClass}>
      <main className="gate">
        <section className="gate__panel" aria-labelledby="gate-title">
          <img className="gate__mark" src="/assets/approved-m.png" alt="" width={48} height={53} />
          <p className="gate__label">Andamooka · South Australia</p>
          <h1 id="gate-title" className="gate__title">{profile.greeting}</h1>
          <p className="gate__body">
            The compound is open to invited guests only for now. Sign in below with the username and password we sent you.
          </p>

          <form className="gate__form" method="post" action={GATE_API}>
            <input type="hidden" name="profile" value={profile.id} />
            <input type="hidden" name="next" value={next} />
            <label className="gate__field-label" htmlFor="gate-username">Username</label>
            <div className="gate__field">
              <input
                id="gate-username"
                className="gate__input"
                name="username"
                type="text"
                required
                maxLength={200}
                autoFocus
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                aria-describedby={message ? 'gate-message' : undefined}
              />
            </div>
            <label className="gate__field-label gate__field-label--next" htmlFor="gate-password">Password</label>
            <PasscodeInput id="gate-password" name="password" autoFocus={false} describedBy={message ? 'gate-message' : undefined} />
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
