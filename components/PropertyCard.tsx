import Image from 'next/image';
import Link from 'next/link';
import { eur, type Property } from '@/lib/properties';
import InspectionFee from '@/components/InspectionFee';
import NoPhoto from '@/components/NoPhoto';
import Spinner from '@/components/Spinner';
import { saveReturnHome } from '@/components/useReturnHome';

export default function PropertyCard({
  p,
  index = 0,
  showSave = false,
  saved = false,
  onToggleSave,
  gateToLogin = false,
  saving = false,
}: {
  p: Property;
  index?: number;
  showSave?: boolean;
  saved?: boolean;
  onToggleSave?: () => void;
  gateToLogin?: boolean;
  saving?: boolean;
}) {
  const rise = index === 0 ? 'rise' : index === 1 ? 'rise-2' : 'rise-3';
  // On the landing page, a logged-out tap on any home action opens
  // login instead of the detail page. Logged-in pages leave this
  // off, so their cards still go to the detail page as before.
  const detailHref = gateToLogin ? '/login' : `/properties/${p.slug}`;
  // "Book inspection" goes to checkout, where the inspection is
  // actually booked. It used to go to the detail page, the same
  // place as "View details", so it booked nothing.
  const bookHref = gateToLogin ? '/login' : `/checkout/${p.slug}`;
  // Remember this home so pressing back glides to this exact card.
  const open = () => saveReturnHome(p.slug);
  return (
    <article id={`home-${p.slug}`} className={`card-lift overflow-hidden rounded-2xl border border-line bg-white ${rise}`}>
      <Link href={detailHref} onClick={open}>
        <div className="relative h-44 overflow-hidden">
          {p.images[0] ? (
            <Image src={p.images[0]} alt={p.title} fill sizes="(max-width: 640px) 100vw, 33vw" className="img-zoom object-cover" />
          ) : (
            <NoPhoto />
          )}
        </div>
      </Link>
      <div className="p-4">
        <p className="text-xl font-extrabold text-velvet">{eur(p.rent)} <span className="text-sm font-semibold text-muted">/ month</span></p>
        <Link href={detailHref} onClick={open} className="mt-1 block font-bold hover:underline">{p.title}</Link>
        <p className="mt-1 text-sm text-muted">{p.city} · {p.bedrooms} bed · {p.bathrooms} bath · {p.sizeM2} m2</p>
        <p className="mt-1 text-sm font-bold text-strawberry">Inspection fee <InspectionFee fee={p.fee} /></p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href={detailHref} onClick={open} className="btn-press rounded-full border border-line bg-white px-4 py-3 text-sm font-bold text-velvet">View details</Link>
          <Link href={bookHref} className="btn-press rounded-full bg-strawberry px-4 py-3 text-sm font-bold text-white">Book inspection</Link>
          {showSave && (
            <button
              onClick={onToggleSave}
              disabled={saving}
              aria-pressed={saved}
              className={`btn-press flex items-center gap-2 rounded-full px-4 py-3 text-sm font-bold disabled:opacity-60 ${
                saved ? 'bg-velvet text-white' : 'border border-line bg-white text-velvet'
              }`}
            >
              {saving && <Spinner className="h-3.5 w-3.5" />}
              {saved ? 'Saved' : 'Save'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
