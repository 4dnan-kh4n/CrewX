import React, { useEffect, useState } from 'react';
import { supabase } from '../content/supabase';

export default function VendorAccess({ formId }) {
  const [vendors, setVendors] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('create');
  const [confirmed, setConfirmed] = useState(false);
  const [emailConfirmed, setEmailConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setVendors([]); setError('');
    supabase.rpc('list_event_vendors', { p_form_id: formId }).then(({data,error:err}) => {
      if (!active) return;
      if (err) setError('Vendor access is not ready. Run the vendor access database setup first.');
      else setVendors(data || []);
    });
    return () => { active = false; };
  }, [formId,revision]);
  async function change(address, grant) {
    if (!grant && !window.confirm(`Remove ${address} from this event? They will no longer be able to review its volunteers.`)) return;
    setBusy(true); setError(''); setMessage('');
    if (grant) {
      const {data:ready,error:privacyError} = await supabase.rpc('vendor_privacy_ready');
      if (privacyError || ready !== true) {setBusy(false);setError('Run the latest vendor access database setup to protect volunteer contact details first.');return;}
    }
    const {error:err} = await supabase.rpc('manage_vendor_access', {p_form_id:formId,p_email:address,p_grant:grant});
    setBusy(false);
    if (err) { setError(grant && err.message?.includes('USER_NOT_FOUND') ? 'No confirmed account was found with this email. Create a vendor account first.' : 'Could not change access. Check the database setup and try again.'); return; }
    setEmail(''); setConfirmed(false); setRevision(n=>n+1);
    setMessage(grant ? 'Vendor access granted for this event.' : 'Vendor access removed.');
  }
  async function create(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const {data,error:sessionError} = await supabase.auth.getSession();
      if (sessionError || !data.session?.access_token) throw new Error('Your session has expired. Please sign in again.');
      const response = await fetch('/api/vendor-create', {method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${data.session.access_token}`},body:JSON.stringify({email:email.trim(),password,formId,sharingConfirmed:confirmed,emailConfirmed})});
      let result;
      try { result = await response.json(); } catch { throw new Error('Account creation is unavailable. Please try again.'); }
      if (!response.ok) throw new Error(result.error || 'Could not create the account.');
      setPassword(''); setConfirmed(false); setEmailConfirmed(false); setRevision(n=>n+1);
      if (result.granted) {setEmail('');setMessage('Vendor account created and access granted. Share the email, password and sign-in link securely; no email is sent automatically.');}
      else {setMode('existing');setMessage(result.message || 'Account created. Give it access to this event using the form below.');}
    } catch (err) { setError(err.message || 'Could not create the account. Please try again.'); }
    finally { setBusy(false); }
  }
  return <div className="admin-panel"><h2>Vendor access</h2><p>Vendors can see names, photos and selected details for this event and change review status. Phone numbers, email addresses and free-text answers are hidden. They cannot edit the form or delete volunteers.</p><p>Before sharing existing applications, check that volunteers were told their details may be shared for event selection.</p>{error && <p className="admin-error" role="alert">{error}</p>}{message && <p className="admin-success" role="status">{message}</p>}<div className="va-tabs" aria-label="Account type"><button type="button" className={mode==='create'?'active':''} onClick={()=>{setMode('create');setError('');setMessage('');setPassword('');}}>Create vendor account</button><button type="button" className={mode==='existing'?'active':''} onClick={()=>{setMode('existing');setError('');setMessage('');setPassword('');}}>Use existing account</button></div><form onSubmit={mode==='create' ? create : e=>{e.preventDefault();change(email.trim(),true);}}><label>Vendor email<input type="email" autoComplete="off" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="vendor@example.com" /></label>{mode==='create' && <><label>Temporary password<input type="password" autoComplete="new-password" minLength="12" maxLength="128" required value={password} onChange={e=>setPassword(e.target.value)} /><small>Use at least 12 characters. Share it securely with the vendor, who can change it after signing in.</small></label><label className="va-check"><input type="checkbox" required checked={emailConfirmed} onChange={e=>setEmailConfirmed(e.target.checked)} /> I have checked that this email belongs to the vendor.</label></>}<label className="va-check"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> I have checked that these applications may be shared with this vendor.</label><div className="va-access-actions"><button className="admin-primary" disabled={busy}>{busy?'Please wait…':mode==='create'?'Create account and give access':'Give event access'}</button></div></form><h3>People with access</h3>{vendors.length ? <ul className="va-vendor-list">{vendors.map(vendor=><li key={vendor.email}><span>{vendor.email}</span><button type="button" className="admin-remove" disabled={busy} onClick={()=>change(vendor.email,false)}>Remove access</button></li>)}</ul> : <p>No vendors have access to this event yet.</p>}<p className="va-vendor-link">Vendor sign-in: <a href={`${window.location.origin}/vendor`}>{window.location.origin}/vendor</a></p></div>;
}
