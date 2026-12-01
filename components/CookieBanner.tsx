'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { COOKIE_PREFS_KEY, saveCookiePrefs } from '@/lib/cookie-prefs';

export default function CookieBanner() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(COOKIE_PREFS_KEY) === null) setShown(true);
    } catch {
      setShown(true);
    }
  }, []);

  if (!shown) return null;

  const accept = () => {
    saveCookiePrefs({ preferences: true, analytics: false, marketing: false });
    setShown(false);
  };

  const reject = () => {
    saveCookiePrefs({ preferences: false, analytics: false, marketing: false });
    setShown(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 bg-velvetdark px-4 py-3 text-white shadow-[0_-8px_30px_rgba(61,11,20,0.35)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
        <p className="text-sm font-extrabold">Cookies</p>
        <Link href="/cookie-policy" className="btn-press text-sm font-bold text-white/80 underline">Cookie Policy</Link>
        <Link href="/cookie-settings" className="btn-press text-sm font-bold text-white/80 underline">Cookie settings</Link>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={reject} className="btn-press rounded-full border border-white/40 px-4 py-2 text-sm font-bold text-white">Reject</button>
          <button type="button" onClick={accept} className="btn-press rounded-full bg-strawberry px-4 py-2 text-sm font-bold text-white">Accept</button>
        </div>
      </div>
    </div>
  );
}
