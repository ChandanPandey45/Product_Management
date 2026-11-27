'use client';

import { useEffect, useState } from 'react';

/**
 * Blinkit/Amazon syncs drive Chrome + Python on your own PC, so they only work when the app
 * runs locally. On a deployed host (e.g. Vercel) the sync buttons are hidden.
 */
export function useLocalSync(): boolean {
  const [local, setLocal] = useState(false);
  useEffect(() => {
    const h = window.location.hostname;
    setLocal(h === 'localhost' || h === '127.0.0.1' || /^192\.168\./.test(h) || /^10\./.test(h));
  }, []);
  return local;
}
