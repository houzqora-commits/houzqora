'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchSavedSlugs, getCurrentUser, setPendingPath, toggleSavedSlug } from '@/lib/queries';
import Spinner from '@/components/Spinner';

// Save on the detail page. The dashboard cards already have this;
// the detail page had no way to save at all. Logged out, the tap
// goes to login and comes back to this home afterwards.
export default function SaveButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((u) => {
      if (cancelled) return;
      setUserId(u ? u.id : null);
      if (u) fetchSavedSlugs(u.id).then((s) => { if (!cancelled) setSaved(s.includes(slug)); });
    });
    return () => { cancelled = true; };
  }, [slug]);

  const toggle = async () => {
    if (!userId) {
      setPendingPath(`/properties/${slug}`);
      router.push('/login');
      return;
    }
    setSaving(true);
    try {
      const nowSaved = await toggleSavedSlug(userId, slug);
      setSaved(nowSaved);
    } finally {
      setSaving(false);
    }
  };

  return (
    <button onClick={toggle} disabled={saving} aria-pressed={saved} className={`btn-press mt-3 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 font-bold disabled:opacity-60 ${saved ? 'bg-white text-velvet' : 'border border-white/40 text-white'}`}>
      {saving && <Spinner className="h-3.5 w-3.5" />}
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}
