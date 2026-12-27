import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../content/supabase';
import { VolunteerDetails, volunteerCity } from './VolunteerFormsAdmin';
import './admin.css';
import './volunteer.css';

export default function VendorPortal() {
  const [session,setSession] = useState(null), [loading,setLoading] = useState(true);
  const [email,setEmail] = useState(''), [password,setPassword] = useState('');
  const [forms,setForms] = useState([]), [selected,setSelected] = useState(null);
  const [rows,setRows] = useState([]), [photos,setPhotos] = useState({}), [count,setCount] = useState(0), [page,setPage] = useState(0);
  const [person,setPerson] = useState(null), [error,setError] = useState(''), [busy,setBusy] = useState(false);
  const [changing,setChanging] = useState(false), [newPassword,setNewPassword] = useState(''), [confirmPassword,setConfirmPassword] = useState(''), [passwordMessage,setPasswordMessage] = useState('');
  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,current) => {if (active) {setSession(current);setLoading(false);}});
    supabase.auth.getSession().then(({data})=>{if (active) {setSession(data.session);setLoading(false);}});
    return ()=>{active=false;subscription.unsubscribe();};
  },[]);
  useEffect(() => {
    setForms([]);setSelected(null);setRows([]);setPhotos({});setPerson(null);
    if (!session) return;
    let active=true;
    supabase.from('volunteer_forms').select('id,title,created_at').order('created_at',{ascending:false}).then(({data,error:err})=>{
      if (!active) return;
      if (err) setError('Could not load your events. Please contact CrewX.'); else setForms(data || []);
    });
    return ()=>{active=false;};
  },[session?.user?.id]);
  useEffect(() => {
    if (!session || !selected) return;
    let active=true;
    async function load() {
      setRows([]);setPhotos({});setPerson(null);setError('');
      const {data,count:total,error:err} = await supabase.from('volunteer_submissions').select('id,full_name,email,phone,answers,questions_snapshot,review_status,created_at',{count:'exact'}).eq('form_id',selected.id).order('created_at',{ascending:false}).range(page*24,page*24+23);
      if (!active) return;
      if (err) {setError('Could not load volunteers. Your event access may have been removed.');return;}
      setRows(data || []);setCount(total || 0);
      const images=await Promise.all((data || []).map(async row=>{const result=await supabase.rpc('get_volunteer_photo',{p_submission_id:row.id});return [row.id,result.error || !result.data ? '' : result.data.replace(/\s/g,'')];}));
      if (active) setPhotos(Object.fromEntries(images));
    }
    load();return ()=>{active=false;};
  },[session?.user?.id,selected?.id,page]);
  async function signIn(e) {
    e.preventDefault();setError('');setBusy(true);
    const {error:err}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    setBusy(false);setPassword('');if(err)setError('Could not sign in. Check your email and password.');
  }
  async function signOut() { await supabase.auth.signOut();setError('');setChanging(false);setNewPassword('');setConfirmPassword('');setPasswordMessage(''); }
  async function changePassword(e) {
    e.preventDefault();setPasswordMessage('');
    if (newPassword.length < 12 || newPassword !== confirmPassword) {setPasswordMessage('Use at least 12 characters and make sure both passwords match.');return;}
    setBusy(true);const {error:err}=await supabase.auth.updateUser({password:newPassword});setBusy(false);
    if (err) {setPasswordMessage('Could not change your password. Please contact CrewX.');return;}
    setNewPassword('');setConfirmPassword('');setPasswordMessage('Password updated.');
  }
  async function status(id,value) {
    setError('');
    const {data,error:err}=await supabase.from('volunteer_submissions').update({review_status:value}).eq('form_id',selected.id).eq('id',id).select('id');
    if(err || !data?.length) {setError('Could not update the status. Your event access may have been removed.');return;}
    setRows(previous=>previous.map(row=>row.id===id?{...row,review_status:value}:row));
  }
  const volunteer=rows.find(row=>row.id===person);
  if (loading) return <main className="admin-login"><p>Checking your account…</p></main>;
  if (!supabase) return <main className="admin-login"><div className="admin-login-box"><h1>Vendor sign-in unavailable</h1><p>Please contact CrewX.</p></div></main>;
  if (!session) return <main className="admin-login"><div className="admin-login-box"><Link to="/" className="admin-brand">crew<span>X</span></Link><h1>Vendor sign-in</h1><p>Sign in with the account CrewX gave you.</p><form onSubmit={signIn}><label>Email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error && <p className="admin-error" role="alert">{error}</p>}<button className="admin-primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button></form><Link to="/">Back to website</Link></div></main>;
  return <main className="vendor-page"><header className="vendor-header"><Link to="/" className="admin-brand">crew<span>X</span><small>VENDOR PORTAL</small></Link><div className="vendor-header-actions"><button className="admin-secondary" onClick={()=>{setChanging(value=>!value);setPasswordMessage('');}}>Change password</button><button className="admin-secondary" onClick={signOut}>Sign out</button></div></header><div className="vendor-content va">{changing && <form className="admin-panel vendor-password" onSubmit={changePassword}><h2>Change password</h2><label>New password<input type="password" autoComplete="new-password" minLength="12" required value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength="12" required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label>{passwordMessage && <p role="status">{passwordMessage}</p>}<button className="admin-primary" disabled={busy}>Save password</button></form>}{selected ? <><button className="va-back" onClick={()=>{setSelected(null);setPage(0);setError('');}}>← All events</button><div className="va-heading"><div><span className="va-kicker">VOLUNTEER REVIEW</span><h1>{selected.title}</h1><p>{count} {count===1?'response':'responses'} · Status changes are visible to CrewX.</p></div></div>{error && <p className="admin-error" role="alert">{error}</p>}{volunteer && <VolunteerDetails row={volunteer} photo={photos[volunteer.id]} error={error} onClose={()=>setPerson(null)} onStatus={status} />}{rows.length ? <ul className="va-responses">{rows.map(row=><li className="va-response" key={row.id}><button className="va-summary va-summary-button" onClick={()=>setPerson(row.id)}><span className="va-person">{photos[row.id] ? <img src={`data:image/jpeg;base64,${photos[row.id]}`} alt=""/> : <span className="va-photo-placeholder">Photo</span>}<span className="va-person-info"><strong className="va-person-name">{row.full_name}</strong><span>{row.phone}</span><span>{volunteerCity(row)}</span></span></span><span className="va-list-actions"><span className={`va-review-badge ${row.review_status}`}>{row.review_status === 'not_selected' ? 'Not selected' : row.review_status === 'shortlisted' ? 'Shortlisted' : 'New'}</span><span className="va-more">More details</span></span></button></li>)}</ul> : <div className="va-empty"><p>No volunteer responses on this page.</p></div>}<div className="va-pagination"><button className="admin-secondary" disabled={page===0} onClick={()=>setPage(n=>n-1)}>Previous</button><span>Page {page+1}</span><button className="admin-secondary" disabled={(page+1)*24>=count} onClick={()=>setPage(n=>n+1)}>Next</button></div></> : <><h1>Your events</h1><p>Choose an event to review its volunteers.</p>{error && <p className="admin-error" role="alert">{error}</p>}{forms.length ? <div className="va-list vendor-event-list">{forms.map(form=><button className="va-form-card" key={form.id} onClick={()=>{setSelected(form);setPage(0);}}><strong>{form.title}</strong><small>Review volunteers</small></button>)}</div> : <div className="va-empty"><p>No events are assigned to your account. Please contact CrewX.</p></div>}</>}</div></main>;
}
