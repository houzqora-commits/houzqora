'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { getCurrentUser, type AppUser } from '@/lib/queries';
import PasswordField from '@/components/PasswordField';
import Spinner from '@/components/Spinner';

export default function AccountClient() {
  const router = useRouter();
  const [user, setUser] = useState<AppUser | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsMsg, setDetailsMsg] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    getCurrentUser().then((u) => {
      setUser(u);
      if (u) {
        setName(u.name);
        setPhone(u.phone || '');
      }
      setLoaded(true);
    });
  }, []);

  // A delete tap arms the button; it disarms by itself after 4
  // seconds, so a stray tap cannot delete the account later.
  useEffect(() => {
    if (!confirmingDelete) return;
    const t = setTimeout(() => setConfirmingDelete(false), 4000);
    return () => clearTimeout(t);
  }, [confirmingDelete]);

  if (!loaded) return <p className="mt-6">Loading your account...</p>;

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

  const saveDetails = async () => {
    if (!name.trim()) {
      setDetailsMsg('Enter your name.');
      return;
    }
    setSavingDetails(true);
    setDetailsMsg('');
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ name: name.trim(), phone: phone.trim() })
        .eq('id', user.id);
      if (error) throw error;
      await supabase.auth.updateUser({ data: { name: name.trim(), phone: phone.trim() } });
      setDetailsMsg('Saved.');
    } catch {
      setDetailsMsg('Could not save your details.');
    } finally {
      setSavingDetails(false);
    }
  };

  const savePassword = async () => {
    if (newPassword.length < 6) {
      setPasswordMsg('Your new password needs at least 6 characters.');
      return;
    }
    setSavingPassword(true);
    setPasswordMsg('');
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setPasswordMsg('Password changed.');
    } catch {
      setPasswordMsg('Could not change your password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const deleteAccount = async () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Log in first.');
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || 'Could not delete your account.');
      await supabase.auth.signOut();
      router.push('/');
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Could not delete your account.');
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const input = 'mt-1 block w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none';
  const label = 'block text-xs font-extrabold text-velvet';

  return (
    <div>
      <h1 className="mt-4 text-3xl font-extrabold text-velvet">Account</h1>

      <section className="mt-6 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-xl font-extrabold text-velvet">Your details</h2>
        <p className="mt-2 text-sm text-muted">{user.email}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className={label}>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} disabled={savingDetails} className={input} />
          </label>
          <label className={label}>
            Phone
            <input value={phone} onChange={(e) => setPhone(e.target.value)} disabled={savingDetails} className={input} />
          </label>
        </div>
        {detailsMsg && <p className="mt-3 text-sm font-bold text-velvet">{detailsMsg}</p>}
        <button
          type="button"
          onClick={saveDetails}
          disabled={savingDetails}
          className="btn-press mt-4 flex items-center gap-2 rounded-full bg-strawberry px-5 py-3 font-bold text-white disabled:opacity-60"
        >
          {savingDetails && <Spinner className="h-3.5 w-3.5" />}Save details
        </button>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-xl font-extrabold text-velvet">Change password</h2>
        <PasswordField value={newPassword} onChange={setNewPassword} placeholder="New password" disabled={savingPassword} />
        {passwordMsg && <p className="mt-3 text-sm font-bold text-velvet">{passwordMsg}</p>}
        <button
          type="button"
          onClick={savePassword}
          disabled={savingPassword}
          className="btn-press mt-4 flex items-center gap-2 rounded-full bg-strawberry px-5 py-3 font-bold text-white disabled:opacity-60"
        >
          {savingPassword && <Spinner className="h-3.5 w-3.5" />}Change password
        </button>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-xl font-extrabold text-velvet">Delete account</h2>
        <p className="mt-2 text-sm text-muted">Deleting your account removes your profile, bookings and saved homes. This cannot be undone.</p>
        {deleteError && <p className="mt-3 text-sm font-bold text-strawberry">{deleteError}</p>}
        <button
          type="button"
          onClick={deleteAccount}
          disabled={deleting}
          className={`btn-press mt-4 flex items-center gap-2 rounded-full px-5 py-3 font-bold text-white disabled:opacity-60 ${
            confirmingDelete ? 'bg-[#B91C1C]' : 'bg-velvet'
          }`}
        >
          {deleting && <Spinner className="h-3.5 w-3.5" />}
          {deleting ? 'Deleting...' : confirmingDelete ? 'Tap again to delete' : 'Delete account'}
        </button>
      </section>
    </div>
  );
}
