import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../content/supabase';
import { QUESTION_TYPES } from '../content/volunteerForms';
import './volunteer.css';
import VendorAccess from './VendorAccess';
import { clearNavigation, formNavigationKey, readNavigation, writeNavigation } from '../content/navigationMemory';

const fresh = () => ({ title:'', description:'', status:'closed', questions:[] });
const prepare = form => ({...form, questions:form.questions.map(q => ({...q, optionsText:(q.options || []).join('\n')}))});
const question = () => ({id:crypto.randomUUID(), label:'', type:'short', required:false, optionsText:''});

export function volunteerCity(row) {
  const question = (row.questions_snapshot || []).find(q => /^(?:current |your |home )?(?:city|town)(?: of residence)?[?\s]*$/i.test((q.label || '').trim()));
  const answer = question && row.answers?.[question.id];
  return typeof answer === 'string' && answer.trim() ? answer.trim() : 'City not provided';
}

function SuccessDialog({ title, message, onClose }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog data-lenis-prevent className="va-success-dialog" ref={dialog} onClose={onClose} aria-labelledby="va-success-title" aria-describedby="va-success-message"><div className="va-success-mark" aria-hidden="true">✓</div><h2 id="va-success-title">{title}</h2><p id="va-success-message">{message}</p><button type="button" className="admin-primary" autoFocus onClick={() => dialog.current?.close()}>Done</button></dialog>;
}

function PhotoDialog({ photo, name, onClose }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog data-lenis-prevent className="va-photo-dialog" ref={dialog} onClose={onClose} aria-label={`Photo of ${name}`}><div className="va-photo-dialog-header"><span>{name}’s photo</span><button type="button" className="va-dialog-close" autoFocus onClick={() => dialog.current?.close()} aria-label="Close photo">×</button></div><img src={`data:image/jpeg;base64,${photo}`} alt={`Profile photo of ${name}`}/></dialog>;
}

export function VolunteerDetails({ row, photo, error, onClose, onStatus, onDelete, readOnly = false }) {
  const dialog = useRef(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);
  async function remove() { setDeleting(true); const removed = await onDelete(row.id); setDeleting(false); if (removed) dialog.current?.close(); }
  return <><dialog data-lenis-prevent className="va-volunteer-dialog" ref={dialog} onClose={onClose} aria-labelledby="va-volunteer-title"><div className="va-dialog-header"><div><span className="va-kicker">VOLUNTEER DETAILS</span><h2 id="va-volunteer-title">{row.full_name}</h2></div><button type="button" className="va-dialog-close" autoFocus onClick={() => dialog.current?.close()} aria-label="Close volunteer details">×</button></div><div className="va-dialog-profile">{photo ? <button type="button" className="va-photo-button" onClick={() => setPhotoOpen(true)} aria-label={`View full photo of ${row.full_name}`}><img src={`data:image/jpeg;base64,${photo}`} alt=""/><span>View photo</span></button> : <div className="va-photo-missing">Photo unavailable</div>}<div>{row.phone && <p><strong>Mobile</strong><br/>{row.phone}</p>}{row.email && <p><strong>Email</strong><br/>{row.email}</p>}<p><strong>Registered on</strong><br/>{new Date(row.created_at).toLocaleString('en-IN')}</p></div></div><div className="va-dialog-answers">{(row.questions_snapshot || []).map(q=><div className="va-answer" key={q.id}><strong>{q.label}</strong><p>{Array.isArray(row.answers[q.id]) ? row.answers[q.id].join(', ') : row.answers[q.id] || '—'}</p></div>)}</div><label className="va-status">Review status<select value={row.review_status} disabled={readOnly} onChange={e=>onStatus(row.id,e.target.value)}><option value="new">New</option><option value="shortlisted">Shortlisted</option><option value="not_selected">Not selected</option></select></label>{error && <p className="admin-error" role="alert">{error}</p>}{onDelete && <button type="button" className="admin-remove va-delete-volunteer" disabled={deleting} onClick={remove}>{deleting ? 'Deleting…' : 'Delete volunteer'}</button>}</dialog>{photoOpen && photo && <PhotoDialog photo={photo} name={row.full_name} onClose={() => setPhotoOpen(false)} />}</>;
}

export default function VolunteerFormsAdmin({ onDirtyChange, userId }) {
  const [forms,setForms] = useState([]); const [selected,setSelected] = useState(null);
  const [draft,setDraft] = useState(null); const [tab,setTab] = useState('setup');
  const [rows,setRows] = useState([]); const [photos,setPhotos] = useState({}); const [page,setPage] = useState(0); const [count,setCount] = useState(0);
  const [busy,setBusy] = useState(false); const [error,setError] = useState(''); const [message,setMessage] = useState('');
  const [revision,setRevision] = useState(0);
  const [dirty,setDirty] = useState(false);
  const [notice,setNotice] = useState(null);
  const [volunteerId,setVolunteerId] = useState(null);
  const [includePhotos,setIncludePhotos] = useState(false);
  const [exporting,setExporting] = useState(false);
  const [exportProgress,setExportProgress] = useState('');
  const [exportFile,setExportFile] = useState(null);
  const exportController = useRef(null);
  const navigationKey = formNavigationKey(userId);
  const restoreLocation = useRef(readNavigation(navigationKey));
  useEffect(() => () => exportController.current?.abort(), []);
  useEffect(() => () => { if (exportFile) URL.revokeObjectURL(exportFile.url); }, [exportFile]);
  function cancelExport() { exportController.current?.abort(); exportController.current = null; setExporting(false); setExportProgress(''); setExportFile(null); }

  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  const update = changes => { setDraft(previous => ({...previous,...changes})); setDirty(true); setMessage(''); };
  useEffect(() => { const warn = e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } }; window.addEventListener('beforeunload',warn); return () => window.removeEventListener('beforeunload',warn); },[dirty]);
  async function loadForms() {
    const {data,error:err} = await supabase.from('volunteer_forms').select('*').order('created_at',{ascending:false});
    if (err) {setError('Could not load forms. Check that the volunteer forms database setup is complete.');return;}
    const available = data || []; setForms(available);
    const saved = restoreLocation.current; restoreLocation.current = null;
    if (saved?.formId) {
      const form = available.find(item => item.id === saved.formId);
      if (form) {
        setSelected(form); setDraft(prepare(form));
        setTab(['setup','responses','vendors'].includes(saved.tab) ? saved.tab : 'setup');
        setPage(Number.isSafeInteger(saved.page) && saved.page >= 0 && saved.page <= 10000 ? saved.page : 0);
      } else { clearNavigation(navigationKey); setMessage('That event form is no longer available.'); }
    }
  }
  useEffect(() => { loadForms(); },[]);
  useEffect(() => {
    if (!selected?.id || tab !== 'responses') return;
    let active = true;
    async function load() {
      setRows([]); setPhotos({}); setError('');
      const {data,count:total,error:err} = await supabase.from('volunteer_submissions').select('id,full_name,email,phone,answers,questions_snapshot,review_status,created_at',{count:'exact'}).eq('form_id',selected.id).order('created_at',{ascending:false}).range(page*24,page*24+23);
      if (!active) return;
      if (err) {setError('Could not load volunteer data. Please try again.'); return;}
      setRows(data || []); setCount(total || 0);
      const images = await Promise.all((data || []).map(async row => {const result = await supabase.rpc('get_volunteer_photo',{p_submission_id:row.id}); return [row.id,result.error || !result.data ? '' : result.data.replace(/\s/g,'')];}));
      if (active) setPhotos(Object.fromEntries(images));
    }
    load(); return () => {active=false;};
  },[selected?.id,tab,page,revision]);
  useEffect(() => { if (selected?.id) writeNavigation(navigationKey,{formId:selected.id,tab,page}); },[navigationKey,selected?.id,tab,page]);
  function leave() { if (dirty && !window.confirm('Discard unsaved form changes?')) return; restoreLocation.current=null; clearNavigation(navigationKey); cancelExport(); setSelected(null); setDraft(null); setDirty(false); setError(''); setMessage(''); }
  function select(form) { restoreLocation.current=null; if (!form.id) clearNavigation(navigationKey); cancelExport(); setSelected(form); setDraft(prepare(form)); setTab('setup'); setPage(0); setDirty(false); setError(''); setMessage(''); }
  function add() {select({...fresh(), id:null});}
  function changeQuestion(id,changes) {update({questions:draft.questions.map(q => q.id === id ? {...q,...changes} : q)});}
  async function save(event) {
    event.preventDefault(); setError(''); setMessage('');
    const questions = draft.questions.map(({optionsText,...q}) => ({...q,label:q.label.trim(), ...(q.type === 'choice' || q.type === 'multiple' ? {options:[...new Set(optionsText.split('\n').map(s=>s.trim()).filter(Boolean))]} : {options:[]})}));
    if (!draft.title.trim() || questions.some(q => !q.label || ((q.type === 'choice' || q.type === 'multiple') && (q.options.length < 1 || q.options.length > 20 || q.options.some(o=>o.length>120))))) {setError('Add an event name, a label for each question and 1–20 options for each choice question.');return;}
    setBusy(true);
    const payload = {title:draft.title.trim(),description:draft.description.trim(),status:draft.status,questions};
    const result = selected.id ? await supabase.from('volunteer_forms').update(payload).eq('id',selected.id).select().single() : await supabase.from('volunteer_forms').insert(payload).select().single();
    setBusy(false);
    if (result.error) {setError('Could not save this form. Check your connection and database setup.'); return;}
    setSelected(result.data); setDraft(prepare(result.data)); setDirty(false); setNotice({title:'Form saved', message:'Your changes have been saved. You can copy the form link and share it with volunteers.'}); await loadForms();
  }
  async function removeForm() {
    if (!window.confirm('Delete this form and ALL its volunteer data and photos? This cannot be undone.')) return;
    setBusy(true); const {error:err} = await supabase.from('volunteer_forms').delete().eq('id',selected.id); setBusy(false);
    if (err) {setError('Could not delete the form. Please try again.');return;} clearNavigation(navigationKey); setDirty(false); setSelected(null); setDraft(null); setMessage('Form and its data deleted.'); await loadForms();
  }
  async function removeResponses(id) {
    if (!window.confirm(id ? 'Delete this volunteer and their photo? This cannot be undone.' : 'Delete ALL volunteer data and photos for this event? This cannot be undone.')) return false;
    let query = supabase.from('volunteer_submissions').delete().eq('form_id',selected.id);
    if (id) query=query.eq('id',id);
    const {error:err} = await query;
    if (err) {setError('Could not delete volunteer data. Please try again.'); return false;} setPage(0);setRevision(n=>n+1);setMessage('Volunteer data deleted.'); return true;
  }
  async function changeStatus(id,status) {
    const {error:err} = await supabase.from('volunteer_submissions').update({review_status:status}).eq('id',id).eq('form_id',selected.id);
    if (err) setError('Could not update the status. Please try again.'); else setRows(previous=>previous.map(row=>row.id===id ? {...row,review_status:status} : row));
  }
  async function exportExcel() {
    const controller = new AbortController();
    exportController.current = controller; setExporting(true); setExportFile(null); setError(''); setMessage(''); setExportProgress('Preparing responses…');
    try {
      const {createVolunteerWorkbook,fetchVolunteerResponses} = await import('../content/volunteerExcel');
      const all = await fetchVolunteerResponses(supabase,selected.id,controller.signal);
      if (!all.length) { setExportProgress('There are no responses to export.'); return; }
      let exportPhotos = null;
      if (includePhotos) {
        exportPhotos = {};
        for (let start=0; start<all.length; start+=4) {
          setExportProgress(`Preparing photos (${Math.min(start+4,all.length)} of ${all.length})…`);
          const batch = await Promise.all(all.slice(start,start+4).map(async row => {
            const {data,error:photoError} = await supabase.rpc('get_volunteer_photo',{p_submission_id:row.id}).abortSignal(controller.signal);
            if (photoError || !data) throw new Error('Photo unavailable');
            return [row.id,data];
          }));
          Object.assign(exportPhotos,Object.fromEntries(batch));
        }
      }
      setExportProgress('Creating your Excel file…');
      if (controller.signal.aborted) return;
      const bytes = createVolunteerWorkbook(all,exportPhotos);
      const filename = `CrewX-${selected.title.replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60) || 'volunteers'}-volunteers.xlsx`;
      const url = URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      if (controller.signal.aborted) {URL.revokeObjectURL(url);return;}
      setExportFile({url,filename}); setExportProgress(`${all.length} ${all.length === 1 ? 'response' : 'responses'} ready to download.`);
    } catch {
      if (!controller.signal.aborted) {setError('Could not prepare the Excel file. Check your connection and try again. If a photo is unavailable, try without photos.');setExportProgress('');}
    } finally {
      if (exportController.current === controller) {exportController.current=null;setExporting(false);}
    }
  }
  const volunteer = rows.find(row => row.id === volunteerId);
  const link = selected?.id ? `${window.location.origin}/apply/${selected.id}` : '';
  async function copy() {setMessage(''); try {await navigator.clipboard.writeText(link);setNotice({title:'Link copied', message:'The form link is ready to paste and share with your volunteers.'});} catch {setMessage('Could not copy automatically. Select and copy the link below.');}}
  if (!selected) return <div className="va"><div className="va-heading"><div><h2>Event forms</h2><p>Create one form for each event and share its link with your volunteers.</p></div><button className="admin-primary" onClick={add}>Create a form</button></div>{error && <p className="admin-error" role="alert">{error}</p>}{message && <p className="admin-success" role="status">{message}</p>}{forms.length ? <div className="va-list">{forms.map(form=><button className="va-form-card" key={form.id} onClick={()=>select(form)}><span className={`va-pill ${form.status}`}>{form.status}</span><strong>{form.title}</strong><small>Manage form and volunteer data</small></button>)}</div> : <div className="va-empty"><h3>No forms yet</h3><p>Create your first event form to start collecting volunteer details.</p></div>}</div>;
  return <div className="va">{notice && <SuccessDialog title={notice.title} message={notice.message} onClose={() => setNotice(null)} />}{volunteer && <VolunteerDetails row={volunteer} photo={photos[volunteer.id]} error={error} onClose={() => setVolunteerId(null)} onStatus={changeStatus} onDelete={removeResponses} />}<button type="button" className="va-back" onClick={leave}>← All forms</button><div className="va-heading"><div><span className="va-kicker">EVENT FORM</span><h2>{selected.title || 'New form'}</h2><p>Name, email, Indian mobile number and profile photo are always required.</p></div>{selected.id && <span className={`va-pill ${selected.status}`}>{selected.status}</span>}</div>{error && <p className="admin-error" role="alert">{error}</p>}{message && <p className="admin-success" role="status">{message}</p>}{selected.id && <div className="va-tabs"><button className={tab==='setup'?'active':''} onClick={()=>setTab('setup')}>Form setup</button><button className={tab==='responses'?'active':''} onClick={()=>setTab('responses')}>Volunteer data</button><button className={tab==='vendors'?'active':''} onClick={()=>setTab('vendors')}>Vendor access</button></div>}
  {tab === 'vendors' && selected.id ? <VendorAccess formId={selected.id} /> : tab === 'setup' ? <form onSubmit={save}><div className="admin-panel"><h2>Event details</h2><label>Event name<input maxLength="120" required value={draft.title} onChange={e=>update({title:e.target.value})}/></label><label>Form introduction<textarea maxLength="2000" rows="4" value={draft.description} onChange={e=>update({description:e.target.value})} placeholder="Tell volunteers about the event and the help you need."/></label><label>Form status<select value={draft.status} onChange={e=>update({status:e.target.value})}><option value="closed">Closed — not accepting responses</option><option value="open">Open — accepting responses</option></select></label>{selected.id && <div className="va-share"><label>Shareable form link<input readOnly value={link} onFocus={e=>e.target.select()}/></label><button type="button" className="admin-secondary" onClick={copy}>Copy link</button><small>Save the form as open before sharing it.</small></div>}</div><div className="admin-panel"><div className="va-heading"><div><h2>Extra questions</h2><p>Add up to 20 questions for this event.</p></div></div>{draft.questions.map((q,index)=><div className="va-question" key={q.id}><div className="va-heading"><strong>Question {index+1}</strong><button type="button" className="admin-remove" onClick={()=>update({questions:draft.questions.filter(item=>item.id!==q.id)})}>Remove</button></div><label>Question<input required maxLength="200" value={q.label} onChange={e=>changeQuestion(q.id,{label:e.target.value})}/></label><label>Answer type<select value={q.type} onChange={e=>changeQuestion(q.id,{type:e.target.value})}>{QUESTION_TYPES.map(type=><option key={type.value} value={type.value}>{type.label}</option>)}</select></label>{['choice','multiple'].includes(q.type) && <label>Options, one per line<textarea rows="4" value={q.optionsText} onChange={e=>changeQuestion(q.id,{optionsText:e.target.value})}/></label>}<label className="va-check"><input type="checkbox" checked={q.required} onChange={e=>changeQuestion(q.id,{required:e.target.checked})}/> Required question</label></div>)}<div className="va-add-question"><button type="button" className="admin-secondary" disabled={draft.questions.length>=20} onClick={()=>update({questions:[...draft.questions,question()]})}>Add question</button></div></div><div className="va-actions"><button className="admin-primary" disabled={busy}>{busy?'Saving…':'Save form'}</button>{selected.id && <button type="button" className="admin-remove" disabled={busy} onClick={removeForm}>Delete form and all data</button>}</div></form> : <div><div className="va-heading"><div><h2>Volunteer data</h2><p>{count} {count===1?'response':'responses'} · Photos and details are visible to admins and vendors you allow for this event.</p></div><button type="button" className="admin-remove" disabled={!count || exporting} onClick={()=>removeResponses()}>Delete all data</button></div><div className="va-export"><div><strong>Export volunteer data</strong><p>Download all responses for this event as an Excel file.</p><label className="va-export-option"><input type="checkbox" checked={includePhotos} disabled={exporting} onChange={e=>{setIncludePhotos(e.target.checked);setExportFile(null);setExportProgress('');}}/> Include photos <span>(makes the file larger)</span></label></div><div className="va-export-actions"><button type="button" className="admin-secondary" disabled={!count || exporting} onClick={exportExcel}>{exporting ? 'Preparing…' : 'Export to Excel'}</button>{exportFile && <a className="admin-primary va-download" href={exportFile.url} download={exportFile.filename}>Download Excel</a>}{exportProgress && <span className="va-export-progress" role="status">{exportProgress}</span>}</div></div>{rows.length ? <ul className="va-responses">{rows.map(row=><li className="va-response" key={row.id}><button type="button" className="va-summary va-summary-button" onClick={()=>{setError('');setVolunteerId(row.id);}}><span className="va-person">{photos[row.id] ? <img src={`data:image/jpeg;base64,${photos[row.id]}`} alt=""/> : <span className="va-photo-placeholder" aria-hidden="true">Photo</span>}<span className="va-person-info"><strong className="va-person-name">{row.full_name}</strong><span>{row.phone}</span><span>{volunteerCity(row)}</span></span></span><span className="va-list-actions"><span className={`va-review-badge ${row.review_status}`}>{row.review_status === 'not_selected' ? 'Not selected' : row.review_status === 'shortlisted' ? 'Shortlisted' : 'New'}</span><span className="va-more">More details</span></span></button></li>)}</ul> : <div className="va-empty"><p>No volunteer responses on this page yet.</p></div>}<div className="va-pagination"><button className="admin-secondary" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page+1}</span><button className="admin-secondary" disabled={(page+1)*24>=count} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>}</div>;
}
