'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { eur } from '@/lib/properties';
import { fetchBookings, fetchAllProperties, getCurrentUser, upsertBooking, type AppUser, type BookingState } from '@/lib/queries';
import Spinner from '@/components/Spinner';
import AgentLink from './AgentLink';
import InspectionFee from '@/components/InspectionFee';
import NoPhoto from '@/components/NoPhoto';
import { viewingSlots } from '@/lib/slots';
import DiscountBookingsCard from '@/components/DiscountBookingsCard';
import type { Property } from '@/lib/properties';

function clearPendingParam() {
  if (typeof window === 'undefined') return;
  window.history.replaceState(null, '', '/bookings');
}

export default function BookingsClient() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [homes, setHomes] = useState<Record<string, BookingState>>({});
  const [picking, setPicking] = useState<string | null>(null);
  const [allProperties, setAllProperties] = useState<Property[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  // The slot list is fixed when the page loads, so the pills never
  // shift if the clock crosses a slot boundary mid-session.
  const [slots] = useState(() => viewingSlots());

  useEffect(() => {
    (async () => {
      const u = await getCurrentUser();
      setUser(u);
      setAllProperties(await fetchAllProperties());
      if (u) {
        const fetched = await fetchBookings(u.id);
        setHomes(fetched);
        // After a gateway payment the customer returns here before
        // the payment webhook has marked the booking paid. The
        // return URL carries ?payment=pending&slug=..., so the
        // booking is shown as processing instead of an empty page
        // while confirmation lands.
        const params = new URLSearchParams(window.location.search);
        const slug = params.get('slug') || '';
        if (params.get('payment') === 'pending' && slug) {
          const state = fetched[slug];
          if (state && !state.paid) setPendingSlug(slug);
          else clearPendingParam();
        }
      }
      setLoaded(true);
    })();
  }, []);

  // While a payment is pending, re-check every 5 seconds for up to
  // 2 minutes. The moment the webhook marks the booking paid, the
  // processing card goes away and the booking appears.
  useEffect(() => {
    if (!pendingSlug || !user) return;
    let attempts = 0;
    const timer = setInterval(async () => {
      attempts += 1;
      const fetched = await fetchBookings(user.id);
      setHomes(fetched);
      if (fetched[pendingSlug]?.paid) {
        setPendingSlug(null);
        clearPendingParam();
        clearInterval(timer);
      } else if (attempts >= 24) {
        clearInterval(timer);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [pendingSlug, user]);

  if (!loaded) return <p className="mt-6">Loading bookings...</p>;

  if (!user) {
    return (
      <div className="mt-6 rounded-2xl border border-line bg-white p-6">
        <h1 className="text-xl font-extrabold text-velvet">Please log in</h1>
        <div className="mt-4 flex gap-3">
          <Link href="/login" className="btn-press rounded-full bg-velvet px-5 py-3 font-bold text-white">Log in</Link>
          <Link href="/signup" className="btn-press rounded-full bg-strawberry px-5 py-3 font-bold text-white">Sign up</Link>
        </div>
      </div>
    );
  }

  // Every booking row is shown: paid, slotted, or just requested.
  // An unpaid booking with no slot used to be hidden, so a user
  // who generated the authority to pay could never pick a slot
  // in Bookings, even though the terms tell them to.
  const entries = Object.entries(homes);

  // Tap a slot to pick it, tap the one already picked to clear it.
  // The change is shown at once, then saved. If the save fails,
  // the change is undone and the user is told, so the screen never
  // shows a slot the agent cannot see.
  const pickSlot = async (slug: string, slot: string) => {
    setSlotError(null);
    setPicking(`${slug}:${slot}`);
    const previous = homes[slug];
    const next = { ...previous, slot: previous.slot === slot ? '' : slot };
    setHomes((h) => ({ ...h, [slug]: next }));
    let saved = false;
    if (user) saved = await upsertBooking(user.id, slug, next);
    if (!saved) {
      setHomes((h) => ({ ...h, [slug]: previous }));
      setSlotError(slug);
    }
    setPicking(null);
  };

  const checkAgain = async () => {
    if (!user || !pendingSlug) return;
    setChecking(true);
    const fetched = await fetchBookings(user.id);
    setHomes(fetched);
    if (fetched[pendingSlug]?.paid) {
      setPendingSlug(null);
      clearPendingParam();
    }
    setChecking(false);
  };

  const pendingHome = pendingSlug ? allProperties.find((x) => x.slug === pendingSlug) : undefined;

  return (
    <div>
      <h1 className="mt-4 text-3xl font-extrabold text-velvet">Bookings</h1>
      <DiscountBookingsCard />
      {pendingSlug && (
        <div className="mt-6 rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-extrabold text-velvet">Payment processing</h2>
          {pendingHome && <p className="mt-1 font-bold">{pendingHome.title}</p>}
          <p className="mt-1 text-sm text-muted">Your payment is being confirmed. Your booking will appear here once it is confirmed.</p>
          <button type="button" onClick={checkAgain} disabled={checking} className="btn-press mt-4 flex items-center gap-2 rounded-full bg-strawberry px-5 py-3 font-bold text-white disabled:opacity-60">
            {checking && <Spinner className="h-3.5 w-3.5" />}Check again
          </button>
        </div>
      )}
      {entries.length === 0 && !pendingSlug ? (
        <div className="mt-6 rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-extrabold text-velvet">No active bookings</h2>
          <Link href="/dashboard" className="btn-press mt-4 inline-block rounded-full bg-strawberry px-5 py-3 font-bold text-white">Dashboard</Link>
        </div>
      ) : entries.map(([slug, state]) => {
        const p = allProperties.find((x) => x.slug === slug);
        if (!p) return null;
        const status = state.slot ? 'Viewing scheduled' : 'Inspection requested';
        return (
          <article key={slug} className="mt-4 grid gap-4 rounded-2xl border border-line bg-white p-4 sm:grid-cols-[110px_1fr_auto]">
            <div className="relative h-24 w-full overflow-hidden rounded-xl sm:h-[90px] sm:w-[110px]">
              {p.images[0] ? (
                <Image src={p.images[0]} alt={p.title} fill sizes="110px" className="object-cover" />
              ) : (
                <NoPhoto />
              )}
            </div>
            <div>
              <p className="font-bold">{p.title}</p>
              <p className="text-sm text-muted">{p.city} · {eur(p.rent)} / month · Inspection <InspectionFee fee={p.fee} /> · To secure {eur(p.securing)}</p>
              <p className="mt-2"><span className="rounded-full bg-[#FFF0EF] px-3 py-1 text-xs font-extrabold text-velvet">{status}</span></p>
              {/* The pills show for every booking, paid or not, so an
                  unpaid user can pick a slot in Bookings as the terms
                  promise. The picked slot is highlighted; tap it again
                  to clear it, tap another to change it. */}
              <div className="mt-3 flex flex-wrap gap-2">
                {slots.map((s) => (
                  <button key={s} onClick={() => pickSlot(slug, s)} disabled={picking !== null} className={`btn-press flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-bold disabled:opacity-60 ${state.slot === s ? 'border-strawberry bg-strawberry text-white' : 'border-line bg-white'}`}>{picking === `${slug}:${s}` && <Spinner className="h-3.5 w-3.5" />}{s}</button>
                ))}
              </div>
              {slotError === slug && (
                <p className="mt-2 text-sm font-bold text-[#B91C1C]">Could not save your viewing slot. Please try again.</p>
              )}
            </div>
            <div>
              {state.paid && <p className="text-sm font-extrabold text-green-700">Request recorded</p>}
              <div className="mt-2"><AgentLink href={`/agents?slug=${encodeURIComponent(slug)}&title=${encodeURIComponent(p.title)}&city=${encodeURIComponent(p.city)}`} className="btn-press inline-block rounded-full border border-line px-4 py-2 text-sm font-bold text-velvet">Message agency</AgentLink></div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
