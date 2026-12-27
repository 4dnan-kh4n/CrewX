import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../content/supabase';
import { useSiteContent } from '../content/SiteContent';
import { compressPhoto, validateVolunteer } from '../content/volunteerForms';
import './volunteer.css';
import Arrow from '../components/Arrow';

const messages = {
  DUPLICATE_REGISTRATION:'You have already registered for this event using this email or mobile number.',
  FORM_CLOSED:'This form is closed or is no longer available.',
  FORM_FULL:'This form is full and is no longer accepting registrations.',
  REQUIRED_ANSWER:'Please answer all required questions.',
  INVALID_DETAILS:'Please check your name, email and Indian mobile number.',
  INVALID_PHOTO:'There was a problem with the photo. Please choose another one.',
  INVALID_ANSWERS:'Please check your answers and try again.',
};

function Question({ question, value, onChange }) {
  const id = `question-${question.id}`;
  const label = <span className="vf-question-label">{question.label}{question.required && <span aria-hidden="true"> *</span>}</span>;
  if (question.type === 'multiple') return <fieldset className="vf-question"><legend>{label}</legend>{question.options.map(option => <label className="vf-option" key={option}><input type="checkbox" checked={(value || []).includes(option)} onChange={event => onChange(event.target.checked ? [...(value || []),option] : (value || []).filter(item => item !== option))}/>{option}</label>)}</fieldset>;
  return <label className="vf-question" htmlFor={id}>{label}{question.type === 'long' ? <textarea id={id} rows="4" maxLength="2000" required={question.required} value={value || ''} onChange={e => onChange(e.target.value)}/> : question.type === 'choice' ? <select id={id} required={question.required} value={value || ''} onChange={e => onChange(e.target.value)}><option value="">Select an option</option>{question.options.map(option => <option key={option} value={option}>{option}</option>)}</select> : <input id={id} type="text" inputMode={question.type === 'number' ? 'decimal' : undefined} maxLength={question.type === 'short' ? 2000 : undefined} required={question.required} value={value || ''} onChange={e => onChange(e.target.value)}/>}</label>;
}

export default function VolunteerForm() {
  const { formId } = useParams();
  const { value } = useSiteContent();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [name,setName] = useState(''); const [email,setEmail] = useState(''); const [phone,setPhone] = useState('');
  const [photo,setPhoto] = useState(null); const [answers,setAnswers] = useState({}); const [consent,setConsent] = useState(false);
  const [sending,setSending] = useState(false); const [error,setError] = useState(''); const [done,setDone] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(formId || '')) { setLoadError('This form link is not available.'); setLoading(false); return; }
      const { data, error: requestError } = await supabase.rpc('get_volunteer_form',{ p_form_id:formId });
      if (!active) return;
      if (requestError) setLoadError('Could not load this form. Please check your connection and try again.');
      else if (!data || data.status !== 'open') setLoadError('This form is closed or is no longer available.');
      else setForm(data);
      setLoading(false);
    }
    load(); return () => { active = false; };
  }, [formId]);
  async function submit(event) {
    event.preventDefault(); setError('');
    const invalid = validateVolunteer({name,email,phone,photo,consent});
    if (invalid) { setError(invalid); return; }
    for (const question of form.questions) {
      const answer = answers[question.id];
      if (question.required && (!answer || (Array.isArray(answer) && answer.length === 0) || (typeof answer === 'string' && !answer.trim()))) { setError(`Please answer: ${question.label}`); return; }
    }
    setSending(true);
    try {
      const compressedPhoto = await compressPhoto(photo);
      const { error: submitError } = await supabase.rpc('submit_volunteer_form',{p_form_id:formId,p_name:name.trim(),p_email:email.trim(),p_phone:phone,p_photo:compressedPhoto,p_answers:answers,p_consent:consent});
      if (submitError) { const match = Object.keys(messages).find(key => (submitError.message || '').includes(key)); throw new Error(match ? messages[match] : 'Could not submit your form. Please check your connection and try again.'); }
      setDone(true); setPhoto(null); setAnswers({}); setName(''); setEmail(''); setPhone('');
    } catch (failure) { setError(failure.message || 'Could not submit your form. Please try again.'); }
    finally { setSending(false); }
  }
  return <main className="vf-page"><div className="vf-wrap"><header className="vf-top"><Link to="/" className="vf-brand" aria-label="CrewX home">crew<span>X</span><small>WORKFORCE SOLUTION</small></Link><span>EVENT CREW REGISTRATION</span></header>{loading ? <div className="vf-card"><p>Loading the form…</p></div> : loadError ? <div className="vf-card"><h1>Form unavailable</h1><p>{loadError}</p><Link className="vf-link" to="/">Visit CrewX</Link></div> : done ? <div className="vf-card vf-success"><span className="vf-eyebrow">REGISTRATION COMPLETE</span><h1>Thank you for joining in.</h1><p>Your details have been submitted for <strong>{form.title}</strong>.</p><p>We’ll share the shortlisted volunteer list in our WhatsApp community. Join the community to stay updated.</p><a className="vf-button" href={value('volunteer_link')} target="_blank" rel="noopener noreferrer">Join the WhatsApp community <Arrow direction="upRight" /></a></div> : <><div className="vf-intro"><span className="vf-eyebrow">CREWX · EVENT OPPORTUNITY</span><h1>{form.title}</h1>{form.description && <p className="vf-description">{form.description}</p>}<p>Fill in your details below. Fields marked * are required.</p></div><form className="vf-card" onSubmit={submit}><h2>Your details</h2><label className="vf-question">Full name *<input autoComplete="name" maxLength="120" required value={name} onChange={e=>setName(e.target.value)}/></label><label className="vf-question">Email address *<input type="email" autoComplete="email" maxLength="254" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label className="vf-question">Indian mobile number *<input type="tel" autoComplete="tel" inputMode="tel" maxLength="20" required placeholder="10-digit mobile number" value={phone} onChange={e=>setPhone(e.target.value)}/></label><label className="vf-question">Profile photo *<input type="file" accept="image/jpeg,image/png,image/webp" required onChange={e=>setPhoto(e.target.files?.[0] || null)}/><small>JPG, PNG or WebP, up to 12 MB. Your photo is resized before upload.</small></label>{form.questions.length > 0 && <div className="vf-extra"><h2>Event questions</h2>{form.questions.map(question => <Question key={question.id} question={question} value={answers[question.id]} onChange={answer => setAnswers(previous => ({...previous,[question.id]:answer}))}/>)}</div>}<label className="vf-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required/><span>I agree that CrewX may use my details and photo to review my application and contact me about this event. CrewX may share them with the event organiser or vendor for selection. CrewX can delete the information after the event.</span></label>{error && <p className="vf-error" role="alert">{error}</p>}<button className="vf-button" type="submit" disabled={sending}>{sending ? 'Submitting…' : 'Submit registration'} <Arrow direction="upRight" /></button></form></>}<footer className="vf-footer">CrewX Workforce Solution · Bhopal</footer></div></main>;
}
