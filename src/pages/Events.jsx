import { useSiteContent } from "../content/SiteContent";import React from 'react';
import { Link } from 'react-router-dom';
import Arrow from '../components/Arrow';

function BackHeader() {const { value: contentValue } = useSiteContent();
  return <header className="event-header"><Link className="brand" to="/" aria-label="CrewX home">{contentValue("field_0150")}<span>{contentValue("field_0151")}</span><small>{contentValue("field_0152")}</small></Link><nav><Link to="/events">{contentValue("field_0153")}</Link><Link to="/blog">Blog</Link><Link to="/"><Arrow direction="left" />{contentValue("field_0154")}</Link></nav></header>;
}
function EventFooter() {const { value: contentValue } = useSiteContent();
  return <footer className="event-footer"><Link className="brand" to="/">{contentValue("field_0155")}<span>{contentValue("field_0156")}</span><small>{contentValue("field_0157")}</small></Link><p>{contentValue("field_0158")}</p><div><Link to="/events">{contentValue("field_0159")}</Link><Link to="/blog">Blog</Link><Link to="/">{contentValue("field_0160")}<Arrow direction="up" /></Link></div><p>© {new Date().getFullYear()}{contentValue("field_0161")}</p></footer>;
}
function EventNavigation({ current }) {const { value: contentValue } = useSiteContent();
  return <nav className="event-navigation" aria-label="Event categories"><Link to="/events" aria-current={current === 'upcoming' ? 'page' : undefined}>{contentValue("field_0162")}</Link><Link to="/events/past" aria-current={current === 'past' ? 'page' : undefined}>{contentValue("field_0163")}</Link></nav>;
}
function CrewForm() {const { value: contentValue } = useSiteContent();
  function submit(e) {
    e.preventDefault();
    const entries = [...new FormData(e.currentTarget).entries()].map(([key, value]) => `${key}: ${String(value).replace(/[\r\n]+/g, ' ')}`);
    window.location.href = `mailto:${encodeURIComponent(contentValue("contact_email"))}?subject=${encodeURIComponent('Join CrewX')}&body=${encodeURIComponent(entries.join('\n'))}`;
  }
  return <form className="enquiry-form" onSubmit={submit}><label>{contentValue("field_0164")} *<input name="Full name" autoComplete="name" required maxLength="120" /></label><label>{contentValue("field_0165")} *<input name="Contact number" type="tel" autoComplete="tel" required maxLength="30" /></label><label>{contentValue("field_0166")} *<input name="Email" type="email" autoComplete="email" required maxLength="160" /></label><label className="form-wide">{contentValue("field_0167")}<textarea name="Experience" rows="4" maxLength="1500" /></label><p className="form-note">* Required fields. {contentValue("field_0168")}</p><button className="button" type="submit">{contentValue("field_0169")}<Arrow direction="upRight" /></button></form>;
}
export function EventsPage() {const { value: contentValue, content } = useSiteContent();
  return <><BackHeader /><main className="event-section events-page"><EventNavigation current="upcoming" /><span className="chapter-number">{contentValue("field_0170")}</span><h1>{contentValue("field_0171")}<br /><em>{contentValue("field_0172")}</em></h1>{content.upcomingEvents.length ? <div className="past-events-grid">{content.upcomingEvents.map((event,index) => <article className="past-event-card" key={index}>{event.image && <div className="past-event-image"><img src={event.image} alt={event.alt || ''}/></div>}<div className="past-event-details"><span>{event.location}{event.date ? ` · ${event.date}` : ''}</span><h2>{event.name}</h2><p>{event.description}</p>{event.link && <p><a className="event-link" href={event.link}>{contentValue('upcoming_more_label')} <Arrow direction="upRight" /></a></p>}</div></article>)}</div> : <p>{contentValue("field_0173")}</p>}<Link className="button" to="/join">{contentValue("field_0174")}<Arrow direction="upRight" /></Link></main><EventFooter /></>;
}
export function PastEventsPage() {const { value: contentValue, content } = useSiteContent();
  return <><BackHeader /><main className="event-section past-events-page"><EventNavigation current="past" /><div className="past-events-intro"><span className="chapter-number">{contentValue("field_0175")}</span><h1>{contentValue("field_0176")}<br /><em>{contentValue("field_0177")}</em></h1><p>{contentValue("field_0178")}</p><p className="past-events-note">{contentValue("field_0179")}</p></div><div className={`past-events-grid${content.pastEvents.length === 4 ? ' past-events-grid--four' : ''}`}>{content.pastEvents.map((event, index) => <article className="past-event-card" key={event.name}><div className="past-event-image"><img src={event.image} alt={event.alt} loading="eager" fetchPriority={index === 0 ? 'high' : 'low'} /></div><div className="past-event-details"><span>{event.location} <span aria-hidden="true">/</span> {contentValue('event_experience_label')}</span><h2>{event.name}</h2><p>{event.description}</p></div></article>)}</div><div className="past-events-cta"><p>{contentValue("field_0180")}</p><a className="button" href={contentValue("field_0181")}>{contentValue("field_0182")}<Arrow direction="upRight" /></a></div></main><EventFooter /></>;
}
export function JoinPage() {const { value: contentValue } = useSiteContent();
  return <><BackHeader /><main className="event-section join-page"><span className="chapter-number">{contentValue("field_0183")}</span><h1>{contentValue("field_0184")}<br /><em>{contentValue("field_0185")}</em></h1><p>{contentValue("field_0186")}</p><div className="join-community"><p>{contentValue("field_0187")}</p><a className="button" href={contentValue('volunteer_link')} target="_blank" rel="noopener noreferrer">{contentValue("field_0188")}<Arrow direction="upRight" /></a></div><CrewForm /></main><EventFooter /></>;
}
