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
const pastEvents = [
  { name: 'Diljit Dosanjh Live', location: 'Indore', image: '/images/gallery-7.jpg', alt: 'Team members working behind the scenes at an event', description: 'Our team helped manage food and drink staff, porters and event crew.' },
  { name: 'Anuv Jain Live', location: 'Indore', image: '/images/gallery-4-optimized.webp', alt: 'Event team backstage at Anuv Jain Live', description: 'Our team provided event crew to Buzz Events and helped coordinate staff on the ground.' },
  { name: 'Adani Grahlaxmi Utsav', location: 'Mumbai', image: '/images/adani-event-optimized.webp', alt: 'The event team on stage at Adani Grahlaxmi Utsav', description: 'Our team supplied event staff and helped with on-ground work at The Westin, Mumbai.' },
];

function EventNavigation({ current }) {
  return <nav className="event-navigation" aria-label="Event categories"><Link to="/events" aria-current={current === 'upcoming' ? 'page' : undefined}>Upcoming events</Link><Link to="/events/past" aria-current={current === 'past' ? 'page' : undefined}>Past events</Link></nav>;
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
  return <><BackHeader/><main className="event-section events-page"><EventNavigation current="upcoming"/><span className="chapter-number">CREWX EXPERIENCES</span><h1>Events &amp;<br/><em>opportunities.</em></h1><p>There are no event opportunities listed right now. Join our crew network to stay connected.</p><Link className="button" to="/join">Join CrewX <Arrow direction="upRight"/></Link></main><EventFooter/></>;
}
export function PastEventsPage() {
  return <><BackHeader/><main className="event-section past-events-page"><EventNavigation current="past"/><div className="past-events-intro"><span className="chapter-number">THE WORK BEHIND THE MOMENTS</span><h1>Events we have<br/><em>been part of.</em></h1><p>From concerts to celebrations, our team has helped make events happen. Here are a few moments from our work.</p><p className="past-events-note">These are experiences of our team and leaders, including work with other companies. They are not presented as events run by CrewX on its own.</p></div><div className="past-events-grid">{pastEvents.map((event, index) => <article className="past-event-card" key={event.name}><div className="past-event-image"><img src={event.image} alt={event.alt} loading="eager" fetchPriority={index === 0 ? 'high' : 'low'}/></div><div className="past-event-details"><span>{event.location} <span aria-hidden="true">/</span> TEAM EXPERIENCE</span><h2>{event.name}</h2><p>{event.description}</p></div></article>)}</div><div className="past-events-cta"><p>Planning an event? Let’s bring the right people together.</p><a className="button" href="mailto:support.crewx@gmail.com">Talk to our team <Arrow direction="upRight"/></a></div></main><EventFooter/></>;
}
export function JoinPage() {
  return <><BackHeader/><main className="event-section join-page"><span className="chapter-number">JOIN THE CREW</span><h1>Be part of<br/><em>what makes it happen.</em></h1><p>Tell us a little about yourself and your event experience.</p><div className="join-community"><p>Want to connect with other volunteers? Join our WhatsApp community.</p><a className="button" href={volunteerCommunityUrl} target="_blank" rel="noopener noreferrer">Join WhatsApp community <Arrow direction="upRight"/></a></div><CrewForm/></main><EventFooter/></>;
}
