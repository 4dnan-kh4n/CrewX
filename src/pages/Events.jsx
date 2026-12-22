import React from 'react';
import { Link } from 'react-router-dom';
import Arrow from '../components/Arrow';
import { volunteerCommunityUrl } from '../data/links';

function BackHeader() {
  return <header className="event-header"><Link className="brand" to="/" aria-label="CrewX home">crew<span>X</span><small>WORKFORCE SOLUTION</small></Link><nav><Link to="/events">Events</Link><Link to="/"><Arrow direction="left"/> Back to story</Link></nav></header>;
}
function EventFooter() {
  return <footer className="event-footer"><Link className="brand" to="/">crew<span>X</span><small>WORKFORCE SOLUTION</small></Link><p>Behind every great event, there's a great crew.</p><div><Link to="/events">Events</Link><Link to="/">Back to home <Arrow direction="up"/></Link></div><p>© {new Date().getFullYear()} CrewX Workforce Solution · Bhopal</p></footer>;
}
function CrewForm() {
  function submit(e) {
    e.preventDefault();
    const entries = [...new FormData(e.currentTarget).entries()].map(([key,value])=>`${key}: ${String(value).replace(/[\r\n]+/g,' ')}`);
    window.location.href = `mailto:support.crewx@gmail.com?subject=${encodeURIComponent('Join CrewX')}&body=${encodeURIComponent(entries.join('\n'))}`;
  }
  return <form className="enquiry-form" onSubmit={submit}><label>Full name<input name="Full name" required maxLength="120"/></label><label>Contact number<input name="Contact number" type="tel" required maxLength="30"/></label><label>Email address<input name="Email" type="email" required maxLength="160"/></label><label className="form-wide">Tell us about your event experience<textarea name="Experience" rows="4" maxLength="1500"/></label><p className="form-note">This opens your email app with your details. Please review and send the email to complete your enquiry.</p><button className="button" type="submit">Prepare crew enquiry <Arrow direction="upRight"/></button></form>;
}
export function EventsPage() {
  return <><BackHeader/><main className="event-section events-page"><span className="chapter-number">CREWX EXPERIENCES</span><h1>Events &amp;<br/><em>opportunities.</em></h1><p>There are no event opportunities listed right now. Join our crew network to stay connected.</p><Link className="button" to="/join">Join CrewX <Arrow direction="upRight"/></Link></main><EventFooter/></>;
}
export function JoinPage() {
  return <><BackHeader/><main className="event-section join-page"><span className="chapter-number">JOIN THE CREW</span><h1>Be part of<br/><em>what makes it happen.</em></h1><p>Tell us a little about yourself and your event experience.</p><div className="join-community"><p>Want to connect with other volunteers? Join our WhatsApp community.</p><a className="button" href={volunteerCommunityUrl} target="_blank" rel="noopener noreferrer">Join WhatsApp community <Arrow direction="upRight"/></a></div><CrewForm/></main><EventFooter/></>;
}
