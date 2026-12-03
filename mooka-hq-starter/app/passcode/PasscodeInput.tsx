'use client';

import {useState} from 'react';

// The passcode field, with a Show / Hide switch so people on a phone can check what they typed.
// The form still posts without JavaScript; the switch is the only part that needs it.
// The named sign-in pages reuse it as the password field (id, name and autoFocus differ).
type Props = {describedBy?: string; id?: string; name?: string; autoFocus?: boolean};

export function PasscodeInput({describedBy, id = 'gate-passcode', name = 'passcode', autoFocus = true}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="gate__field">
      <input
        id={id}
        className="gate__input"
        name={name}
        type={visible ? 'text' : 'password'}
        required
        maxLength={200}
        autoFocus={autoFocus}
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        aria-describedby={describedBy}
      />
      <button
        type="button"
        className="gate__toggle"
        aria-controls={id}
        aria-pressed={visible}
        onClick={() => setVisible(v => !v)}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}
