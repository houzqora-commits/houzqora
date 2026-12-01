'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { getCurrentUser } from '@/lib/queries';

const tabs = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    href: '/bookings',
    label: 'Bookings',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </svg>
    ),
  },
  {
    href: '/transportation',
    label: 'Travel',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12l20-8-6 16-4-7-10-1z" />
      </svg>
    ),
  },
  {
    href: '/saved',
    label: 'Saved',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20.5C7 16.5 3 13.3 3 9.3 3 6.4 5.2 4.5 7.7 4.5c1.5 0 3 .8 4.3 2.3C13.3 5.3 14.8 4.5 16.3 4.5 18.8 4.5 21 6.4 21 9.3c0 4-4 7.2-9 11.2z" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const pathname = usePathname();
  // The nav bar never shows unless a user is logged in, on any
  // page. It starts hidden, then appears once a session is found,
  // and disappears again on logout.
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => {
    getCurrentUser().then((u) => setUserId(u ? u.id : null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  // No bottom nav on the landing page, or on login and signup,
  // where it sits over an auth form that has nothing to do with it.
  if (!userId) return null;
  if (pathname === '/' || pathname === '/login' || pathname === '/signup') return null;
  return (
    <>
      {/* The spacer lives here, not in the layout, so it only
          exists when the fixed nav does. In the layout it left
          96px of dead space under the footer on every page the
          nav never appears on. */}
      <div aria-hidden="true" className="h-24" />
      <nav
        aria-label="Sections"
        className="fixed left-1/2 z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2"
        style={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
      >
      <div className="grid grid-cols-4 gap-1 rounded-full border border-white/10 bg-velvetdark px-2 py-1.5 shadow-[0_18px_40px_rgba(61,11,20,0.45)]">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`btn-press flex flex-col items-center gap-0.5 rounded-full py-1.5 text-xs font-extrabold ${
                active ? 'bg-strawberry text-white shadow-[0_2px_0_rgba(94,18,32,0.3)]' : 'text-white/70'
              }`}
            >
              {tab.icon}
              {tab.label}
            </Link>
          );
        })}
      </div>
      </nav>
    </>
  );
}
