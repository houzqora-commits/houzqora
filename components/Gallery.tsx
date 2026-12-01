'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import NoPhoto from '@/components/NoPhoto';

// Tapping the main photo opens it fullscreen. The viewer has
// previous and next, a photo counter, Escape to close, arrow keys
// to move, and a sideways swipe on touch screens. Closing leaves
// the main gallery on the photo that was showing.
export default function Gallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const touchX = useRef<number | null>(null);

  const close = useCallback(() => setOpen(false), []);
  const prev = useCallback(() => setActive((a) => (a - 1 + images.length) % images.length), [images.length]);
  const next = useCallback(() => setActive((a) => (a + 1) % images.length), [images.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    // Keep the page behind from scrolling while the viewer is open.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close, prev, next]);

  return (
    <div>
      <div className="relative h-72 overflow-hidden rounded-2xl border-4 border-white bg-velvet/10 shadow-[0_18px_40px_rgba(94,18,32,0.16)] sm:h-96">
        {images.length > 0 ? (
          <button type="button" onClick={() => setOpen(true)} aria-label={`View ${title} fullscreen`} className="btn-press relative block h-full w-full cursor-zoom-in">
            <Image src={images[active]} alt={title} fill sizes="(max-width: 640px) 100vw, 60vw" className="object-cover" priority />
          </button>
        ) : (
          <NoPhoto />
        )}
      </div>
      {images.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {images.map((src, i) => (
            <button key={src} onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`} className={`btn-press relative h-20 w-full overflow-hidden rounded-xl border-2 bg-velvet/10 ${active === i ? 'border-strawberry' : 'border-white'}`}>
              <Image src={src} alt="" fill sizes="(max-width: 640px) 33vw, 112px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      {open && images.length > 0 && (
        <div role="dialog" aria-modal="true" aria-label={`${title} photos`} className="fixed inset-0 z-[100] flex flex-col bg-black/90" onClick={close}>
          <div className="flex items-center justify-between p-4 text-white">
            <span className="text-sm font-bold">{active + 1} of {images.length}</span>
            <button type="button" onClick={close} aria-label="Close fullscreen view" className="btn-press flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-xl font-bold">×</button>
          </div>
          <div
            className="relative min-h-0 flex-1"
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (dx < -50) next();
              else if (dx > 50) prev();
            }}
          >
            <Image src={images[active]} alt={title} fill sizes="100vw" className="object-contain" />
          </div>
          <div className="flex items-center justify-between gap-3 p-4">
            <button type="button" onClick={(e) => { e.stopPropagation(); prev(); }} aria-label="Previous photo" disabled={images.length <= 1} className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl font-bold text-white disabled:opacity-40">←</button>
            <span className="min-w-0 truncate text-sm text-white/70">{title}</span>
            <button type="button" onClick={(e) => { e.stopPropagation(); next(); }} aria-label="Next photo" disabled={images.length <= 1} className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl font-bold text-white disabled:opacity-40">→</button>
          </div>
        </div>
      )}
    </div>
  );
}
