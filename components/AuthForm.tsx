'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { clearPendingPath, clearPendingSlug, ensureProfile, fetchBookings, getCurrentUser, getPendingPath, getPendingSlug, upsertBooking } from '@/lib/queries';
import { checkEmailTaken } from '@/lib/email-check';
import { isValidEmail } from '@/lib/validate';
import PasswordField from '@/components/PasswordField';
import Spinner from '@/components/Spinner';
import CountryCodePicker, { COUNTRY_CODES, type CountryCode } from '@/components/CountryCodePicker';

export default function AuthForm({ mode, initialEmail }: { mode: 'signup' | 'login'; initialEmail?: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState<CountryCode>(COUNTRY_CODES[0]);
  const [email, setEmail] = useState(initialEmail ?? '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [emailExists, setEmailExists] = useState(false);
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendSent, setResendSent] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  // A visitor who is already signed in has no business on the
  // login or signup form: pressing back after logging in should
  // not show the form again. Send them to the page they were
  // heading for, or to Dashboard. The submit flag stops this
  // from firing for the sign-in the visitor just did here.
  const submitted = useRef(false);
  useEffect(() => {
    const go = async () => {
      if (submitted.current) return;
      const u = await getCurrentUser();
      if (!u) return;
      const pendingPath = getPendingPath();
      if (pendingPath) {
        clearPendingPath();
        clearPendingSlug();
        router.replace(pendingPath);
      } else {
        router.replace('/dashboard');
      }
    };
    go();
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) go();
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  const submit = async () => {
    submitted.current = true;
    setError('');
    setEmailExists(false);
    if (!isValidEmail(email)) { setError('Please enter a valid email.'); return; }
    if (password.length < 6) { setError('Password needs at least 6 characters.'); return; }
    if (mode === 'signup' && password !== confirmPassword) { setError('Passwords do not match.'); return; }
    if (mode === 'signup' && !name.trim()) { setError('Please enter your full name.'); return; }
    if (mode === 'signup' && !agreed) { setError('Please agree to the Terms and Privacy Policy.'); return; }
    setBusy(true);
    try {
      // Full international number: the constant +code from the
      // picker plus the local digits as typed. If the user typed
      // the code in the box too, it is stripped once so it is not
      // doubled. The phone box stays empty when no number is given.
      // On login this stays empty, so the saved account phone wins.
      const digits = mode === 'signup' ? phone.replace(/[\s-]/g, '').replace(/^\+/, '') : '';
      const fullPhone = !digits
        ? ''
        : digits.startsWith(country.code)
          ? `+${digits}`
          : `+${country.code} ${digits}`;
      if (mode === 'signup') {
        // One email, one account. Supabase on its own does not
        // always stop a second signup: an account that never
        // confirmed just gets a fresh confirmation email, so the
        // visitor believes a second account was made. Check first
        // and stop here with a clear message and a way to log in.
        // If the check itself fails, signUp still runs below and
        // its own "already registered" error is mapped the same
        // way, so a broken check never blocks a new signup.
        const check = await checkEmailTaken(email);
        if (check.taken) {
          setEmailExists(true);
          setError('This email already has an account.');
          setBusy(false);
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          // After confirming, Supabase sends the user straight to
          // /login, with only the email address in the link, so the
          // login box is already filled. The password is never put
          // in a link: only the user knows it, and a link lives in
          // browser history and in the email itself.
          options: {
            data: { name: name.trim(), phone: fullPhone },
            emailRedirectTo: `${window.location.origin}/login?email=${encodeURIComponent(email)}`,
          },
        });
        if (signUpError) {
          // The account was made between the check and this call.
          if (/already registered/i.test(signUpError.message)) {
            setEmailExists(true);
            setError('This email already has an account.');
            setBusy(false);
            return;
          }
          throw signUpError;
        }
        if (!data.session) {
          setShowConfirmPopup(true);
          setBusy(false);
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) {
          if (/not confirmed/i.test(signInError.message)) setNeedsConfirm(true);
          throw signInError;
        }
      }
      const user = await getCurrentUser();
      // On login there is no phone field, so phone is empty here.
      // Fall back to the phone on the account, which signup stored
      // in the account metadata, so a first login after email
      // confirmation still saves the signup phone instead of losing it.
      if (user) await ensureProfile(user, fullPhone || user.phone || '');
      // A pending page wins over a pending home: it is the page the
      // visitor was trying to reach before logging in, such as the
      // agents page after tapping Contact agent while logged out.
      const pendingPath = getPendingPath();
      if (pendingPath && user) {
        clearPendingPath();
        clearPendingSlug();
        router.push(pendingPath);
        return;
      }
      const pending = getPendingSlug();
      if (pending && user) {
        const bookings = await fetchBookings(user.id);
        await upsertBooking(user.id, pending, bookings[pending] || { paid: false, slot: '' });
        clearPendingSlug();
      }
      router.push('/dashboard');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  // The confirmation email is the only way in after signup, and it
  // does not always arrive. Without a resend, a user whose email
  // never landed is stuck. Supabase rate-limits resends, so a
  // repeat tap just reports its error.
  const resendConfirmation = async () => {
    if (!isValidEmail(email)) { setError('Please enter a valid email.'); return; }
    setError('');
    setResendSent(false);
    setResendBusy(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/login?email=${encodeURIComponent(email.trim())}` },
      });
      if (resendError) throw resendError;
      setResendSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not resend the email. Please try again.');
    } finally {
      setResendBusy(false);
    }
  };

  return (
    <>
    <div className="rounded-2xl border border-line bg-white p-6">
      {mode === 'signup' && (
        <>
          <label className="mt-4 block text-xs font-extrabold text-velvet">Full name<input value={name} onChange={(e) => setName(e.target.value)} disabled={busy} placeholder="e.g. Anna de Vries" className="mt-1 block w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none" /></label>
          <span className="mt-3 block text-xs font-extrabold text-velvet">Phone
            <span className="mt-1 flex items-stretch gap-2">
              <CountryCodePicker country={country} onChange={setCountry} disabled={busy} />
              <input value={phone} onChange={(e) => setPhone(e.target.value)} disabled={busy} placeholder="6 00 00 00 00" className="block w-full min-w-0 flex-1 rounded-xl border border-line px-3 py-2.5 text-sm outline-none" />
            </span>
          </span>
        </>
      )}
      <label className="mt-3 block text-xs font-extrabold text-velvet">Email<input value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} placeholder="you@example.com" className="mt-1 block w-full rounded-xl border border-line px-3 py-2.5 text-sm outline-none" /></label>
      <PasswordField value={password} onChange={setPassword} placeholder="At least 6 characters" disabled={busy} />
      {mode === 'signup' && (
        <PasswordField value={confirmPassword} onChange={setConfirmPassword} label="Confirm password" placeholder="Type your password again" disabled={busy} />
      )}
      {mode === 'signup' && (
        <label className="mt-3 flex items-start gap-2 text-sm font-bold text-velvet">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} disabled={busy} className="mt-0.5 h-5 w-5 shrink-0" />
          <span>I agree to the <a href="/terms" className="underline">Terms</a> and <a href="/privacy-policy" className="underline">Privacy Policy</a>.</span>
        </label>
      )}
      {mode === 'login' && (
        <p className="mt-2 text-right text-sm">
          <a href="/forgot-password" className="font-bold text-velvet">Forgot password?</a>
        </p>
      )}
      {error && (
        <p className="mt-3 text-sm font-bold text-strawberry">
          {error}{' '}
          {emailExists && (
            <>
              <a href="/login" className="underline">Log in</a> or sign up with a different email.
            </>
          )}
        </p>
      )}
      {mode === 'login' && needsConfirm && (
        <div className="mt-3">
          <button onClick={resendConfirmation} disabled={resendBusy} className="btn-press w-full rounded-full border border-line bg-white px-5 py-3 font-bold text-velvet disabled:opacity-60">
            {resendBusy ? 'Sending...' : 'Resend confirmation email'}
          </button>
          {resendSent && <p className="mt-2 text-sm font-bold text-green-700">Email sent again. Check your inbox.</p>}
        </div>
      )}
      <button onClick={submit} disabled={busy} className="btn-press mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-strawberry px-5 py-3 font-bold text-white disabled:opacity-60">
        {busy && <Spinner />}
        {mode === 'signup' ? 'Create account and continue' : 'Log in and continue'}
      </button>
      <p className="mt-3 text-center text-sm text-muted">
        {mode === 'signup' ? (<>Already have an account? <a href="/login" className="font-bold text-velvet">Log in</a></>) : (<>New here? <a href="/signup" className="font-bold text-velvet">Sign up</a></>)}
      </p>
    </div>
    {showConfirmPopup && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={() => setShowConfirmPopup(false)}>
        <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.35)]" onClick={(e) => e.stopPropagation()}>
          <button aria-label="Close" onClick={() => setShowConfirmPopup(false)} className="btn-press absolute right-4 top-4 rounded-full bg-cream px-3 py-1 font-extrabold text-velvet">×</button>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-velvet text-white">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="M3 7l9 6 9-6" />
            </svg>
          </div>
          <h2 className="mt-4 text-lg font-extrabold text-velvet">Check your email</h2>
          <p className="mt-2 text-sm text-muted">Check your email to confirm your account, then log in.</p>
          <button onClick={() => { setShowConfirmPopup(false); router.push('/login'); }} className="btn-press mt-5 w-full rounded-full border border-velvet px-5 py-3 font-bold text-velvet">Log in</button>
          <button onClick={resendConfirmation} disabled={resendBusy} className="btn-press mt-3 w-full rounded-full border border-line bg-white px-5 py-3 font-bold text-velvet disabled:opacity-60">
            {resendBusy ? 'Sending...' : 'Resend email'}
          </button>
          {resendSent && <p className="mt-3 text-sm font-bold text-green-700">Email sent again. Check your inbox.</p>}
        </div>
      </div>
    )}
    </>
  );
}
