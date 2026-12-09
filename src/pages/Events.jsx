import Arrow from '../components/Arrow';
import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Link, useSearchParams } from 'react-router-dom';
import { useCountdown } from '../hooks/useCountdown';
import { event, eventPhase, recruitmentIsOpen, openDepartment, recruitmentLabel } from '../data/event';
import { volunteerCommunityUrl } from '../data/links';
import { EventCountdown } from '../components/EventCountdown';

const eventUrl = `/events/${event.slug}`;
function BackHeader() { return <header className="event-header"><Link className="brand" to="/" aria-label="CrewX home">crew<span>X</span><small>WORKFORCE SOLUTION</small></Link><nav><Link to="/events">Events</Link><Link to="/"><Arrow direction="left"/> Back to story</Link></nav></header>; }
function EventPoster({ compact = false, phase = 'upcoming' }) {
  return <div className={`event-poster ${compact?'compact':''} ${event.artwork?'has-artwork':'has-photo'}`}>
    {event.artwork ? <img src={event.artwork} alt={`Official artwork for ${event.name}`} loading="lazy"/> : <><img className="event-poster-photo" src={event.photo} alt="Nucleya performing at a DJ console" loading="lazy"/><span>CREWX · {phase === 'upcoming' ? 'UPCOMING EXPERIENCE' : phase.replaceAll('-', ' ').toUpperCase()}</span><div><small>NEW YEAR'S EVE · BHOPAL</small><strong>NUCLEYA<br/><em>LIVE.</em></strong><p>{event.shortDate}<br/>{event.shortVenue.toUpperCase()}</p></div><span>ARTIST PHOTO · OFFICIAL ARTWORK COMING SOON</span></>}
  </div>;
}
export function FeaturedEvent() {
  const { phase } = useCountdown(event);
  if (phase !== 'upcoming') return null;
  return <section className="featured-event" id="upcoming"><div className="featured-poster"><EventPoster compact/></div><div className="featured-copy"><span className="chapter-number">UPCOMING EXPERIENCES</span><h2>The next big<br/><em>experience.</em></h2><h3>Nucleya Live · Bhopal</h3><p>Welcome the new year with music, lights and the people behind the show.</p><p className="event-meta">{event.dateLabel.toUpperCase()} · {event.shortVenue.toUpperCase()}</p><EventCountdown event={event}/><div className="event-actions"><Link className="button" to={eventUrl}>Explore event <Arrow direction="upRight"/></Link>{recruitmentIsOpen(event)&&<Link className="event-link" to={`/join?event=${event.slug}`}>Join event crew <Arrow direction="upRight"/></Link>}</div><p className="event-note">Event details and planned schedule are subject to organiser confirmation.</p></div></section>;
}
function EmailForm({ kind, joinEvent = false, initialDepartment = '' }) {
  const sponsorship = kind === 'sponsor';
  function submit(e) {
    e.preventDefault();
    const entries = [...new FormData(e.currentTarget).entries()].map(([key,value])=>`${key}: ${String(value).replace(/[\r\n]+/g,' ')}`);
    const subject = sponsorship ? 'Nucleya Live sponsorship enquiry' : 'Join CrewX';
    window.location.href = `mailto:er.adnankh@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(entries.join('\n'))}`;
  }
  return <form className="enquiry-form" onSubmit={submit}><label>{sponsorship?'Company name':'Full name'}<input name={sponsorship?'Company name':'Full name'} required maxLength="120"/></label>{sponsorship&&<><label>Contact person<input name="Contact person" required maxLength="120"/></label><label>Designation<input name="Designation" required maxLength="120"/></label></>}{joinEvent && <><input type="hidden" name="Event" value="Nucleya Live – New Year's Eve 2026"/><label>Event<input value="Nucleya Live – New Year's Eve 2026" readOnly /></label><label>Department<select name="Department" defaultValue={initialDepartment} required><option value="" disabled>Choose a department</option>{event.availableDepartments.filter(d => event.departments.includes(d)).map(d => <option key={d} value={d}>{d}</option>)}</select></label></>}<label>Contact number<input name="Contact number" type="tel" required maxLength="30"/></label><label>Email address<input name="Email" type="email" required maxLength="160"/></label>{sponsorship&&<><label>Business category<input name="Business category" required maxLength="120"/></label><label>Sponsorship interests<input name="Sponsorship interests" required maxLength="200"/></label></>}<label className="form-wide">{sponsorship?'Additional requirements':'Tell us about your event experience'}<textarea name={sponsorship?'Additional requirements':'Experience'} rows="4" maxLength="1500"/></label><p className="form-note">This opens your email app with your details. Please review and send the email to complete your enquiry.</p><button className="button" type="submit">{sponsorship?'Prepare sponsorship email':'Prepare crew enquiry'} <Arrow direction="upRight"/></button></form>;
}
export function EventDetails() {
  const { phase } = useCountdown(event);
  const open = recruitmentIsOpen(event);
  const page = useRef(null);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        gsap.utils.toArray('.event-section h2, .event-section > p, .event-facts > div, .lineup article, .schedule li, .operations-list > details, .sponsorship label').forEach(el => gsap.from(el, { y: 26, opacity: 0.35, duration: 0.7, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: el, start: 'top 94%', once: true } }));
      }, page);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);
  return <><BackHeader/><main className="event-page" ref={page}><section className="event-hero"><div className="event-hero-copy"><span className="chapter-number">NEW YEAR'S EVE 2026 · BHOPAL</span><h1>NUCLEYA<br/><em>LIVE.</em></h1><p>{event.dateLabel} · {event.shortVenue}</p><p>A night of music, lights and the people who bring it all together.</p><EventCountdown event={event}/><div className="event-actions">{phase === 'upcoming' && <a className="button" href="#sponsor">Become a sponsor <Arrow direction="upRight"/></a>}{open&&<Link className="event-link" to={`/join?event=${event.slug}`}>Join event crew <Arrow direction="upRight"/></Link>}</div>{(!event.artwork || event.artists.some(artist => !artist.image)) && <p className="event-note">{!event.artwork && 'Official artwork'}{!event.artwork && event.artists.some(artist => !artist.image) && ' and '}{event.artists.some(artist => !artist.image) && 'artist photos'} coming soon.</p>}</div><EventPoster phase={phase}/></section>
    <section className="event-section event-about"><div><span className="chapter-number">THE EXPERIENCE</span><h2>One night.<br/><em>One big sound.</em></h2><p>Bhopal is getting ready to welcome the new year with Nucleya, live music and a night of entertainment. CrewX is involved in workforce management, event planning and on-ground support.</p><p>For Nucleya Bhopal ticket information, please contact the event organiser. Plans are subject to organiser confirmation.</p></div><dl className="event-facts"><div><dt>Date</dt><dd>{event.dateLabel}</dd></div><div><dt>Venue</dt><dd>{event.shortVenue}</dd></div><div><dt>Organiser</dt><dd>{event.organiser}</dd></div><div><dt>Title partner</dt><dd>{event.partner}</dd></div><div><dt>Expected guests</dt><dd>{event.expectedFootfall}</dd></div><div><dt>Event type</dt><dd>New Year's Eve DJ night</dd></div></dl></section>
    <section className="event-section lineup"><span className="chapter-number">THE LINEUP</span><h2>The artists<br/><em>behind the sound.</em></h2><div className="lineup-grid">{event.artists.map(({name,role,image,credit})=><article key={name}>{image ? <img className="artist-photo" src={image} alt={`Portrait of ${name}`} loading="lazy"/> : <div className="artist-placeholder"><span>ARTIST PHOTO COMING SOON</span></div>}<h3>{name}</h3><p>{role}</p>{credit && <small className="artist-credit">Photo: <a href="https://commons.wikimedia.org/wiki/File:Nucleya_Zoom_Holi_Party_2020.png" target="_blank" rel="noreferrer">Crazy Bollywood via Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a> · resized and converted</small>}</article>)}</div></section>
    <section className="event-section schedule"><div><span className="chapter-number">THE PLAN</span><h2>From doors<br/><em>to last dance.</em></h2><p>Planned timings in Indian Standard Time. The schedule continues into 1 January 2027 and is subject to organiser approval.</p></div><ol>{event.schedule.map(([time,detail])=><li key={time}><details><summary><strong>{time}</strong><span>{detail}</span><span aria-hidden="true">+</span></summary><p>Planned timing · subject to organiser approval.</p></details></li>)}</ol></section>
    <section className="event-section event-operations"><span className="chapter-number">BEHIND THE EXPERIENCE</span><h2>The people behind<br/><em>the experience.</em></h2><p>CrewX is planning a team of {event.expectedWorkforce} people across event departments.</p><div className="operations-list">{event.operations.map(([name,description],i)=><details key={name}><summary><span>{String(i+1).padStart(2,'0')}</span>{name}<b aria-hidden="true">+</b></summary><p>{description}</p></details>)}</div><p className="event-note">{recruitmentLabel(event)}. {open ? 'Choose from the approved departments.' : 'Check back for updates.'}</p>{open&&<Link className="button" to={`/join?event=${event.slug}`}>Apply for the crew <Arrow direction="upRight"/></Link>}</section>
    {phase === 'upcoming' && <section className="event-section sponsorship" id="sponsor"><div><span className="chapter-number">SPONSORSHIP</span><h2>Put your brand<br/><em>in the spotlight.</em></h2><p>Connect with music fans, students and young professionals through sponsorship and brand experiences at Nucleya Live Bhopal.</p></div><EmailForm kind="sponsor"/></section>}
  </main><EventFooter/></>;
}
function EventFooter(){return <footer className="event-footer"><Link className="brand" to="/">crew<span>X</span><small>WORKFORCE SOLUTION</small></Link><p>Behind every great event, there's a great crew.</p><div><Link to="/events">Events</Link><Link to="/">Back to home <Arrow direction="up"/></Link></div><p>© {new Date().getFullYear()} CrewX Workforce Solution · Bhopal</p></footer>}
export function EventsPage() {
  const { phase } = useCountdown(event);
  const open = recruitmentIsOpen(event);
  return <><BackHeader/><main className="event-section events-page"><span className="chapter-number">CREWX EXPERIENCES</span><h1>Events &<br/><em>opportunities.</em></h1>{phase==='upcoming'?<><p>Discover what is coming up and join our crew network for future work.</p><Link className="events-listing" to={eventUrl}><img src={event.photo} alt="Nucleya performing at a DJ console" loading="lazy"/><span>31 DEC 2026 · BHOPAL</span><strong>Nucleya Live <Arrow direction="upRight"/></strong><span>{recruitmentLabel(event)}</span></Link></>:<><p>{phase==='completed'?'Previous experience':`Nucleya Live: ${phase.replaceAll('-', ' ')}.`}</p><Link className="events-listing" to={eventUrl}><img src={event.photo} alt="Nucleya performing at a DJ console" loading="lazy"/><strong>Nucleya Live <Arrow direction="upRight"/></strong><span>{phase.replaceAll('-', ' ')}</span></Link></>}{open ? <section className="opportunities"><h2>Open departments</h2>{event.availableDepartments.filter(d => event.departments.includes(d)).map(department=><div key={department}><span>{department}</span><Link to={`/join?event=${event.slug}&department=${encodeURIComponent(department)}`}>Apply now <Arrow direction="upRight"/></Link></div>)}</section> : <p>New opportunities will appear here when recruitment is approved.</p>}<Link className="button" to="/join">Join CrewX <Arrow direction="upRight"/></Link></main><EventFooter/></>;
}
export function JoinPage() {
  const [params] = useSearchParams();
  useCountdown(event);
  const open = recruitmentIsOpen(event);
  const joinEvent = open && params.get('event') === event.slug;
  const requestedDepartment = params.get('department') || '';
  const initialDepartment = openDepartment(event, requestedDepartment);
  return <><BackHeader/><main className="event-section join-page"><span className="chapter-number">JOIN THE CREW</span><h1>Be part of<br/><em>what makes it happen.</em></h1><p>{joinEvent ? 'Tell us about yourself and choose an open department for Nucleya Live.' : open ? 'Tell us a little about yourself and your event experience.' : 'Tell us a little about yourself and your event experience. ' + recruitmentLabel(event) + '.'}</p><div className="join-community"><p>Want to connect with other volunteers? Join our WhatsApp community.</p><a className="button" href={volunteerCommunityUrl} target="_blank" rel="noopener noreferrer">Join WhatsApp community <Arrow direction="upRight"/></a></div><EmailForm kind="join" joinEvent={joinEvent} initialDepartment={initialDepartment}/></main><EventFooter/></>;
}







