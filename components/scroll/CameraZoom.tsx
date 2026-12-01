'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cameraPairs, useRefreshPick } from '@/lib/scrollImages';
import CardScrollbars from './CardScrollbars';

gsap.registerPlugin(ScrollTrigger);

// Layout effect on the client, plain effect on the server, so pin
// spacers and starting transforms are in place before first paint
// and the page does not visibly re-arrange itself on reload.
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;


/*
 * CameraZoom: scroll-controlled zoom, inside a card, not fullscreen.
 * This is an aligned image transition, not a true 3D camera move.
 * No timers, no autoplay. Scroll progress alone moves the zoom.
 * Reduced motion shows the final interior statically, with no pin.
 * The exterior/interior pair is picked once on client mount from
 * cameraPairs, so it only changes on page refresh, never on scroll.
 */
export default function CameraZoom() {
  const pair = useRefreshPick(cameraPairs);
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const exteriorRef = useRef<HTMLDivElement | null>(null);
  const interiorRef = useRef<HTMLDivElement | null>(null);
  const firstHeadingRef = useRef<HTMLDivElement | null>(null);
  const finalHeadingRef = useRef<HTMLDivElement | null>(null);
  const leftThumbRef = useRef<HTMLDivElement | null>(null);
  const rightThumbRef = useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      gsap.set(exteriorRef.current, { opacity: 0, scale: 1 });
      gsap.set(interiorRef.current, { opacity: 1, scale: 1 });
      gsap.set(firstHeadingRef.current, { opacity: 0 });
      gsap.set(finalHeadingRef.current, { opacity: 1, y: 0 });
      gsap.set([leftThumbRef.current, rightThumbRef.current], { yPercent: 300 });
      return;
    }
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      // First card only: its pin starts at scroll 0, so the very
      // first scroll action moves the timeline. The card itself is
      // positioned lower in the page, with a gap above it, so the
      // ribbon and header above it have room to show and the pinned
      // card sits below them instead of covering the header's login
      // and signup buttons on mobile. The ribbon-change refresh keeps
      // that position correct when the ribbon appears or disappears.
      // End distance is card height times the multiplier, so the
      // timeline runs exactly 0 to 1 over the pin distance.
      // Multipliers are a third longer than the originals (6/4.8/3.6),
      // William's choice on 2026-12-01: keep the scrub, longer
      // distance, so a fast swipe moves the animation less and the
      // card is less likely to sit mid-blend.
      const build = (multiplier: number, zoom: number) => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 0,
            end: () => `+=${card.offsetHeight * multiplier}`,
            scrub: 1,
            pin: true,
            pinSpacing: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
        tl.to(exteriorRef.current, { scale: zoom, transformOrigin: '50% 85%', yPercent: -4, ease: 'none' }, 0)
          .to(firstHeadingRef.current, { opacity: 0, y: -20, ease: 'none' }, 0.35)
          .fromTo(interiorRef.current, { opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1, ease: 'none' }, 0.72)
          .to(exteriorRef.current, { opacity: 0, ease: 'none' }, 0.85)
          .fromTo(finalHeadingRef.current, { opacity: 0, y: 30 }, { opacity: 1, y: 0, ease: 'none' }, 0.85);
        // Both scrollbar thumbs share this one tween, so left and right
        // always sit at the same position and follow pinned progress.
        tl.to([leftThumbRef.current, rightThumbRef.current], { yPercent: 300, ease: 'none', duration: tl.duration() }, 0);
      };
      mm.add('(min-width: 1024px)', () => build(8, 1.9));
      mm.add('(min-width: 640px) and (max-width: 1023px)', () => build(6.4, 1.6));
      mm.add('(max-width: 639px)', () => build(4.8, 1.35));
    }, section);
    return () => {
      ctx.revert();
    };
  }, []);
  // Re-measure pin positions when the discount ribbon appears,
  // disappears, or switches, since that shifts everything below it.
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('houzqora-banner-change', refresh);
    return () => window.removeEventListener('houzqora-banner-change', refresh);
  }, []);

  return (
    <section ref={sectionRef} aria-label="Camera zoom" className="relative mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6">
      <div
        ref={cardRef}
        className="relative h-[62vh] min-h-[420px] w-full overflow-hidden rounded-3xl border border-line bg-velvetdark shadow-[0_24px_60px_rgba(94,18,32,0.25)] sm:h-[68vh] sm:min-h-[480px] lg:h-[min(72vh,720px)]"
      >
        <div ref={exteriorRef} className="absolute inset-0">
          <Image
            src={pair.exterior}
            alt={pair.exteriorAlt}
            fill
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover"
            priority
          />
        </div>
        <div ref={interiorRef} className="absolute inset-0 opacity-0">
          <Image
            src={pair.interior}
            alt={pair.interiorAlt}
            fill
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover"
          />
        </div>
        <div ref={firstHeadingRef} className="absolute inset-x-0 top-10 bg-gradient-to-b from-black/60 via-black/30 to-transparent px-6 pb-12 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-white/90 drop-shadow">Wide view, then closer</p>
          <h2 className="mx-auto mt-2 max-w-xl text-3xl font-extrabold text-white drop-shadow sm:text-4xl">Find a place that feels like yours.</h2>
        </div>
        <div ref={finalHeadingRef} className="absolute inset-x-0 bottom-12 bg-gradient-to-t from-black/60 via-black/30 to-transparent px-6 pt-12 text-center opacity-0">
          <h2 className="mx-auto max-w-xl text-3xl font-extrabold text-white drop-shadow sm:text-4xl">Explore homes worth coming home to.</h2>
        </div>
        <CardScrollbars leftThumbRef={leftThumbRef} rightThumbRef={rightThumbRef} />
      </div>
      <div aria-hidden="true" className="mt-4 flex justify-center">
        <div className="flex h-8 w-8 animate-bounce items-center justify-center text-[#5E1220] motion-reduce:animate-none">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
        </div>
      </div>
    </section>
  );
}
