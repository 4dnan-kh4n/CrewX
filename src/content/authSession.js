// Keep private pages in sync with Supabase, including expiry while a tab is open.
export function observeAuthSession(client, onState, options = {}) {
  const now = options.now || Date.now;
  const schedule = options.setTimeout || setTimeout;
  const cancel = options.clearTimeout || clearTimeout;
  const page = options.page || (typeof document !== 'undefined' ? document : null);
  const windowTarget = options.window || (typeof window !== 'undefined' ? window : null);
  let active = true, current = null, timer = null, revision = 0, hadSession = false;

  function clearTimer() { if (timer !== null) { cancel(timer); timer = null; } }
  function expired(session) { return !Number.isFinite(session?.expires_at) || session.expires_at * 1000 <= now(); }
  function publish(session, event) {
    if (!active) return;
    revision++; clearTimer(); current = session || null;
    if (!current) {
      onState({session:null,checking:false,expired:hadSession && event !== 'INITIAL_SESSION'});
      return;
    }
    hadSession = true;
    if (expired(current)) { onState({session:current,checking:true,expired:false}); timer = schedule(check,0); return; }
    onState({session:current,checking:false,expired:false});
    timer = schedule(check, Math.min(current.expires_at * 1000 - now(), 2147483647));
  }
  async function check() {
    timer = null;
    if (!active || !current) return;
    if (!expired(current)) { clearTimer(); timer = schedule(check,Math.min(current.expires_at * 1000 - now(),2147483647)); return; }
    const expected = revision;
    onState({session:current,checking:true,expired:false});
    try {
      // getSession refreshes the token if possible. Never call Supabase inside its auth callback.
      const {data,error} = await client.auth.getSession();
      if (!active || revision !== expected) return;
      if (!error && data?.session && !expired(data.session)) { publish(data.session,'TOKEN_REFRESHED'); return; }
    } catch { /* An expired session must not keep a private page open. */ }
    if (!active || revision !== expected) return;
    try { await client.auth.signOut({scope:'local'}); } catch { /* Close the UI even if offline. */ }
    if (active && revision === expected) publish(null,'SIGNED_OUT');
  }
  function wake() { if (current && expired(current)) { clearTimer(); timer = schedule(check,0); } }
  const {data:{subscription}} = client.auth.onAuthStateChange((event,session) => publish(session,event));
  page?.addEventListener('visibilitychange',wake);
  windowTarget?.addEventListener('pageshow',wake);
  return () => { active=false;revision++;clearTimer();subscription.unsubscribe();page?.removeEventListener('visibilitychange',wake);windowTarget?.removeEventListener('pageshow',wake); };
}
