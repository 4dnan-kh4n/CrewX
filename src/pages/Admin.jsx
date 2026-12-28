import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { allFields, defaultContent, mergeContent } from '../content/defaults';
import { useSiteContent } from '../content/SiteContent';
import { supabase } from '../content/supabase';
import { isAdminUsername } from '../content/adminAuth';
import { useAuthSession } from '../content/useAuthSession';
import { adminNavigationKey, readNavigation, writeNavigation } from '../content/navigationMemory';
import './admin.css';
import VolunteerFormsAdmin from './VolunteerFormsAdmin';
import BlogEditor from './BlogEditor';
import VendorManagement from './VendorManagement';
import { validateBlogPosts } from '../content/blogPosts';

const adminEmail = import.meta.env.VITE_ADMIN_EMAIL;
const listLabels = { services:'Services', pastEvents:'Past event cards', upcomingEvents:'Upcoming event cards' };

function ImageField({ label, value, onChange, onError }) {
  const [uploading, setUploading] = useState(false);
  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      onError('Choose a JPG, PNG or WebP image under 5 MB.'); event.target.value = ''; return;
    }
    setUploading(true); onError('');
    try {
      const extension = { 'image/jpeg':'jpg', 'image/png':'png', 'image/webp':'webp' }[file.type];
      const path = `${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from('website-images').upload(path, file, { contentType:file.type, upsert:false });
      if (error) throw error;
      onChange(supabase.storage.from('website-images').getPublicUrl(path).data.publicUrl);
    } catch { onError('The image could not be uploaded. Check your connection and storage setup.'); }
    finally { setUploading(false); event.target.value = ''; }
  }
  return <div className="admin-field"><label>{label}<input value={value || ''} onChange={event => onChange(event.target.value)} placeholder="Image address" /></label>{value && <img className="admin-image-preview" src={value} alt="" />}<label className="admin-upload">{uploading ? 'Uploading…' : 'Choose an image'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={uploading}/></label></div>;
}

function Collection({ kind, items, onChange, onError }) {
  const isService = kind === 'services';
  const setItem = (index, key, value) => onChange(items.map((item,i) => i !== index ? item : isService ? item.map((part,j) => j === key ? value : part) : { ...item, [key]:value }));
  function remove(index) { if (window.confirm('Remove this item? It will disappear when you publish.')) onChange(items.filter((_,i) => i !== index)); }
  function add() { onChange([...items, isService ? ['', ''] : { name:'', location:'', date:'', image:'', alt:'', description:'', link:'' }]); }
  return <section className="admin-collection"><div className="admin-collection-heading"><div><h2>{listLabels[kind]}</h2><p>Add, edit or remove items. Publish when you are ready.</p></div><button type="button" className="admin-secondary" onClick={add}>+ Add {isService ? 'service' : 'event'}</button></div>{items.length === 0 && <p className="admin-empty">No items yet. Use the add button to create one.</p>}{items.map((item,index) => <div className="admin-item" key={index}><div className="admin-item-heading"><strong>{(isService ? item[0] : item.name) || `New ${isService ? 'service' : 'event'}`}</strong><button type="button" className="admin-remove" onClick={() => remove(index)}>Remove</button></div><label>{isService ? 'Service name' : 'Event name'}<input value={isService ? item[0] : item.name} onChange={e => setItem(index,isService ? 0 : 'name',e.target.value)} /></label>{!isService && <><label>Location<input value={item.location || ''} onChange={e => setItem(index,'location',e.target.value)}/></label>{kind === 'upcomingEvents' && <><label>Date or time<input value={item.date || ''} onChange={e => setItem(index,'date',e.target.value)}/></label><label>Event link<input value={item.link || ''} onChange={e => setItem(index,'link',e.target.value)}/></label></>}<ImageField label="Event image" value={item.image} onChange={value => setItem(index,'image',value)} onError={onError}/><label>Image description<input value={item.alt || ''} onChange={e => setItem(index,'alt',e.target.value)}/></label></>}<label>Description<textarea rows="3" value={isService ? item[1] : item.description} onChange={e => setItem(index,isService ? 1 : 'description',e.target.value)}/></label></div>)}</section>;
}

export default function AdminPage() {
  const { setContent } = useSiteContent();
  const {session, checking, expired} = useAuthSession(supabase);
  const [authorised, setAuthorised] = useState(false);
  const [checkedUser, setCheckedUser] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [draft, setDraft] = useState(defaultContent);
  const [section, setSection] = useState('Hero');
  const [dirty, setDirty] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const sections = useMemo(() => [...new Set(allFields.map(field => field.section))], []);
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId || !authorised || checkedUser !== userId) return;
    const saved = readNavigation(adminNavigationKey(userId)).section;
    setSection(['Blog','Volunteer forms','Vendor management',...sections].includes(saved) ? saved : 'Hero');
  }, [session?.user?.id,authorised,checkedUser,sections]);
  function selectSection(next) {
    setSection(next);
    if (session?.user?.id) writeNavigation(adminNavigationKey(session.user.id),{section:next});
  }
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) { setAuthorised(false); setCheckedUser(null); setDraft(defaultContent); setDirty(false); setFormDirty(false); return; }
    let active = true;
    setAuthorised(false); setCheckedUser(null);
    async function loadEditor() {
      try {
        const {data:allowed,error:permissionError} = await supabase.rpc('is_site_admin');
        if (!active) return;
        if (permissionError || !allowed) {setError(permissionError ? 'Could not check admin access. Please sign in again.' : 'This account does not have admin access.');setCheckedUser(userId);return;}
        const {data,error:readError} = await supabase.from('site_content').select('data').eq('id','published').maybeSingle();
        if (!active) return;
        if (readError) {setError('Could not load the saved website content. Check your connection and database setup.');setCheckedUser(userId);return;}
        setDraft(mergeContent(data?.data)); setDirty(false); setAuthorised(true); setCheckedUser(userId);
      } catch { if (active) {setError('Could not check admin access. Please sign in again.');setCheckedUser(userId);} }
    }
    loadEditor();
    return () => {active=false;};
  }, [session?.user?.id]);
  useEffect(() => {
    const warn = event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  async function login(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      if (!isAdminUsername(username, adminEmail)) {
        setError('Enter your admin email or CrewX username.');
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email:adminEmail, password });
      if (authError) {
        const message = authError.code === 'invalid_credentials' ? 'The password is incorrect. Try the new password or use Forgot password.' : authError.code === 'email_not_confirmed' ? 'The admin email is not confirmed in Supabase.' : authError.status === 429 ? 'Too many sign-in attempts. Please wait a few minutes and try again.' : 'Sign-in is unavailable. Check your internet and try again.';
        setError(message);
        return;
      }
      setPassword('');
    } catch { setError('Could not connect to sign in. Check your internet and try again.'); }
    finally { setBusy(false); }
  }
  async function requestReset() {
    setError(''); setMessage(''); setBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(adminEmail, { redirectTo:`${window.location.origin}/admin/reset-password` });
      if (resetError) throw resetError;
      setMessage('If the account can receive email, a password reset link has been sent. Check your inbox and spam folder.');
    } catch { setError('Could not send a reset email. Please try again later.'); }
    finally { setBusy(false); }
  }
  function changeField(id, value) { setDraft(previous => ({ ...previous, values:{ ...previous.values, [id]:value } })); setDirty(true); setMessage(''); }
  function changeList(kind, items) { setDraft(previous => ({ ...previous, [kind]:items })); setDirty(true); setMessage(''); }
  async function publish() {
    const blogError = validateBlogPosts(draft.blogPosts);
    if (blogError) { setError(blogError); selectSection('Blog'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: saveError } = await supabase.from('site_content').upsert({ id:'published', data:draft, updated_at:new Date().toISOString() });
      if (saveError) throw saveError;
      setContent(mergeContent(draft)); setDirty(false); setMessage('Changes published. Visitors will see them when they load the website.');
    } catch { setError('Changes were not published. Check your connection and admin access, then try again.'); }
    finally { setBusy(false); }
  }
  async function logout() { if ((dirty || formDirty) && !window.confirm('You have unsaved changes. Discard them and sign out?')) return; await supabase.auth.signOut({scope:'local'}); setAuthorised(false); setDirty(false); setDraft(defaultContent); }
  if (!supabase || !adminEmail) return <main className="admin-login"><div className="admin-login-box"><Link to="/" className="admin-brand">crew<span>X</span></Link><h1>Admin setup needed</h1><p>Connect the website to Supabase before using the editor. Follow the setup steps in the project README.</p><Link to="/">Back to website</Link></div></main>;
  if (checking || (session && checkedUser !== session.user?.id)) return <main className="admin-login"><p>Checking your sign-in…</p></main>;
  if (!session || !authorised) return <main className="admin-login"><form className="admin-login-box" onSubmit={login}><Link to="/" className="admin-brand">crew<span>X</span></Link><h1>Website admin</h1><p>{expired ? 'Your session ended. Please sign in again.' : 'Sign in to manage your website.'}</p><label>Username or admin email<input autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={username} onChange={e => setUsername(e.target.value)} required /></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></label>{error && <p className="admin-error" role="alert">{error}</p>}{message && <p className="admin-success" role="status">{message}</p>}<button className="admin-primary" disabled={busy}>{busy ? 'Please wait…' : 'Sign in'}</button><button className="admin-reset-link" type="button" disabled={busy} onClick={requestReset}>Forgot password?</button><Link to="/">Back to website</Link></form></main>;
  const sectionFields = allFields.filter(field => field.section === section);
  return <div className="admin-shell"><aside className="admin-sidebar"><Link to="/" className="admin-brand">crew<span>X</span><small>WEBSITE ADMIN</small></Link><p>Website sections</p><nav aria-label="Website sections"><button className={section === 'Blog' ? 'active' : ''} onClick={() => { selectSection('Blog'); setMessage(''); }}>Blog</button><button className={section === 'Volunteer forms' ? 'active' : ''} onClick={() => { selectSection('Volunteer forms'); setMessage(''); }}>Volunteer forms</button><button className={section === 'Vendor management' ? 'active' : ''} onClick={() => { selectSection('Vendor management'); setMessage(''); }}>Vendor management</button>{sections.map(name => <button key={name} className={section === name ? 'active' : ''} onClick={() => { selectSection(name); setMessage(''); }}>{name}</button>)}</nav><select className="admin-section-select" aria-label="Website section" value={section} onChange={event=>{selectSection(event.target.value);setMessage('');}}>{['Blog','Volunteer forms','Vendor management',...sections].map(name=><option key={name} value={name}>{name}</option>)}</select><button className="admin-signout" onClick={logout}>Sign out</button></aside><main className={`admin-main${section === 'Volunteer forms' ? ' admin-main--volunteer' : ''}`}><header className="admin-top"><div><span>{section === 'Volunteer forms' || section === 'Vendor management' ? 'Manage volunteers' : 'Website content'}</span><h1>{section}</h1><p>{section === 'Volunteer forms' ? 'Create forms and review event applications.' : section === 'Vendor management' ? 'Create and update vendor logins.' : dirty ? 'You have unpublished changes.' : 'Changes are up to date.'}</p></div><div className="admin-actions"><Link to="/" target="_blank" rel="noopener noreferrer">View website ↗</Link>{section !== 'Volunteer forms' && section !== 'Vendor management' && <button type="button" className="admin-primary" disabled={!dirty || busy} onClick={publish}>{busy ? 'Publishing…' : 'Publish changes'}</button>}</div></header>{error && <p className="admin-error" role="alert">{error}</p>}{message && <p className="admin-success" role="status">{message}</p>}<div style={{display:section === 'Volunteer forms' ? 'block' : 'none'}}><VolunteerFormsAdmin key={session.user.id} userId={session.user.id} onDirtyChange={setFormDirty} /></div>{section === 'Vendor management' && <VendorManagement />}{section === 'Blog' && <BlogEditor userId={session.user.id} items={draft.blogPosts} onChange={items => changeList('blogPosts',items)} />}{section !== 'Volunteer forms' && section !== 'Vendor management' && section !== 'Blog' && <><div className="admin-panel"><h2>Content</h2><p>Edit the text, links and images in this section.</p>{sectionFields.map(field => field.type === 'image' ? <ImageField key={field.id} label={field.label} value={draft.values[field.id]} onChange={value => changeField(field.id,value)} onError={setError}/> : <label key={field.id}>{field.label}{field.type === 'text' && field.defaultValue.length > 75 ? <textarea rows="3" value={draft.values[field.id]} onChange={e => changeField(field.id,e.target.value)}/> : <input type={field.type === 'number' ? 'number' : 'text'} min={field.type === 'number' ? 0 : undefined} value={draft.values[field.id]} onChange={e => changeField(field.id,e.target.value)}/>}</label>)}</div>{section === '03 · Services' && <Collection kind="services" items={draft.services} onChange={items => changeList('services',items)} onError={setError}/ >}{section === 'Past events' && <Collection kind="pastEvents" items={draft.pastEvents} onChange={items => changeList('pastEvents',items)} onError={setError}/ >}{section === 'Upcoming events' && <Collection kind="upcomingEvents" items={draft.upcomingEvents} onChange={items => changeList('upcomingEvents',items)} onError={setError}/ >}</>}</main></div>;
}
