import React, { useEffect, useState } from 'react';
import { supabase } from '../content/supabase';

export default function VendorAccess({ formId }) {
  const [vendors, setVendors] = useState([]);
  const [email, setEmail] = useState('');
  const [confirmed, setConfirmed] = useState(false);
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
    const {error:err} = await supabase.rpc('manage_vendor_access', {p_form_id:formId,p_email:address,p_grant:grant});
    setBusy(false);
    if (err) { setError(grant && err.message?.includes('USER_NOT_FOUND') ? 'No confirmed Supabase user was found with this email. Create and confirm the user first.' : 'Could not change access. Check the database setup and try again.'); return; }
    setEmail(''); setConfirmed(false); setRevision(n=>n+1);
    setMessage(grant ? 'Vendor access granted for this event.' : 'Vendor access removed.');
  }
  return <div className="admin-panel"><h2>Vendor access</h2><p>Give an existing Supabase user access to this event only. They can see volunteer names, photos and selected profile details and change review status. Phone numbers, email addresses and free-text answers are hidden. They cannot edit the form or delete volunteers.</p><p>Before sharing existing applications, check that volunteers were told their details may be shared for event selection. New forms explain this when volunteers register.</p>{error && <p className="admin-error" role="alert">{error}</p>}{message && <p className="admin-success" role="status">{message}</p>}<form onSubmit={e=>{e.preventDefault();change(email.trim(),true);}}><label>Vendor email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="vendor@example.com" /></label><label className="va-check"><input type="checkbox" required checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} /> I have checked that these applications may be shared with this vendor.</label><div className="va-access-actions"><button className="admin-primary" disabled={busy}>Give event access</button></div></form><h3>People with access</h3>{vendors.length ? <ul className="va-vendor-list">{vendors.map(vendor=><li key={vendor.email}><span>{vendor.email}</span><button type="button" className="admin-remove" disabled={busy} onClick={()=>change(vendor.email,false)}>Remove access</button></li>)}</ul> : <p>No vendors have access to this event yet.</p>}<p className="va-vendor-link">Vendor sign-in: <a href={`${window.location.origin}/vendor`}>{window.location.origin}/vendor</a></p></div>;
}
