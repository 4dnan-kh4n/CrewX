import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../content/supabase';
import './admin.css';

export default function ResetPassword() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (active && (event === 'PASSWORD_RECOVERY' || event === 'INITIAL_SESSION' || event === 'SIGNED_IN')) { setSession(currentSession); setLoading(false); }
    });
    supabase.auth.getSession().then(({ data }) => { if (active) { setSession(data.session); setLoading(false); } });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  async function submit(event) {
    event.preventDefault(); setError('');
    if (password.length < 12) { setError('Use at least 12 characters for your new password.'); return; }
    if (password !== confirmation) { setError('The passwords do not match.'); return; }
    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword(''); setConfirmation('');
      await supabase.auth.signOut();
      setDone(true);
    } catch { setError('The password could not be changed. Your link may have expired; request a new one.'); }
    finally { setBusy(false); }
  }

  return <main className="admin-login"><div className="admin-login-box"><Link to="/" className="admin-brand">crew<span>X</span></Link><h1>Reset password</h1>{loading ? <p>Checking your reset link…</p> : done ? <><p>Your password has been changed. You can now sign in to the admin panel.</p><Link to="/admin">Go to admin sign-in</Link></> : !session ? <><p>This reset link is invalid or has expired. Request a new link from the admin sign-in page.</p><Link to="/admin">Back to admin sign-in</Link></> : <form onSubmit={submit}><p>Choose a new password for your account.</p><label>New password<input type="password" autoComplete="new-password" minLength="12" value={password} onChange={e => setPassword(e.target.value)} required /></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength="12" value={confirmation} onChange={e => setConfirmation(e.target.value)} required /></label>{error && <p className="admin-error" role="alert">{error}</p>}<button className="admin-primary" disabled={busy}>{busy ? 'Saving…' : 'Set new password'}</button></form>}</div></main>;
}
