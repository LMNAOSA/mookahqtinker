'use client';

import {useState} from 'react';

/** The one #C83E2B element on the page: "Acquire This Stone". */
export function AcquireButton({variantId, className = ''}: {variantId: string; className?: string}) {
  const [buying, setBuying] = useState(false);
  const [error, setError] = useState('');
  async function acquire() {
    setBuying(true);
    setError('');
    try {
      const r = await fetch('/api/catalog/checkout', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({id: variantId})});
      const d = await r.json();
      if (!r.ok || !d.checkout) throw Error(d.error || 'Checkout unavailable');
      window.location.assign(d.checkout);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout unavailable');
      setBuying(false);
    }
  }
  return (
    <>
      <button type="button" className={`acquire caps ${className}`} onClick={acquire} disabled={buying}>
        {buying ? 'Opening checkout…' : 'Acquire This Stone'}
      </button>
      {error && <p className="acquire__error" role="alert">{error}</p>}
    </>
  );
}
