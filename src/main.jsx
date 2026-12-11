import Arrow from './components/Arrow';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './style.css';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import HeroSlider from './components/HeroSlider';
import { FeaturedEvent, EventDetails, EventsPage, JoinPage } from './pages/Events';
import { event } from './data/event';
import { volunteerCommunityUrl } from './data/links';
import { useCountdown } from './hooks/useCountdown';

gsap.registerPlugin(ScrollTrigger);

const services = [
  ['Crew & volunteers', 'We find and select crew members for your event. Before the event, we explain their roles, timings and where they need to be. On the day, we help guide the team and stay in touch with you from start to finish.'],
  ['Stage & production', 'Our crew helps set up, move equipment and work backstage.'],
  ['Food & drinks', 'We provide people for food counters, serving and guest support.'],
  ['Tickets & entry', 'Our team checks tickets, scans QR codes and helps guests enter.'],
  ['Guest & artist care', 'We welcome guests, look after artists and support VIP areas.'],
  ['Crowd support', 'Our crew helps people find their way and keeps queues moving.'],
  ['Event logistics', 'We help move supplies and keep the work on the ground going.'],
  ['Merchandise & help desk', 'We help run merchandise counters and answer visitor questions.'],
];

function Brand() { return <a className="brand" href="#top" aria-label="CrewX home">crew<span>X</span><small>WORKFORCE SOLUTION</small></a>; }
function Chapter({ id, image, alt, number, title, children, align = 'left', position = 'center', className = '' }) {
  return <section id={id} className={`chapter ${className}`}>
    <div className="chapter-sticky"><div className="chapter-photo">{image && <picture><source media="(max-width: 800px)" srcSet={image.replace(/\.webp$/, '-mobile.webp')}/><img src={image} alt={alt} loading="lazy" decoding="async" style={{ objectPosition: position }} /></picture>}</div><div className="chapter-shade" />
      <div className={`chapter-copy ${align}`}><span className="chapter-number">{number} <span> / </span> THE CREW STORY</span><h2>{title}</h2><div className="chapter-body">{children}</div></div>
      <div className="chapter-footer"><span>CREWX · BEHIND THE SCENES</span><span>KEEP SCROLLING <Arrow direction="down"/></span></div>
    </div>
  </section>;
}
function App() {
  const root = useRef(null);
  const [menu, setMenu] = useState(false);
  const [selected, setSelected] = useState(-1);
  const [announcement, setAnnouncement] = useState(true);
  const { phase } = useCountdown(event);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 800px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    const sections = () => [...(root.current?.querySelector('main')?.children || [])];
    const update = () => {
      frame = 0;
      const items = sections();
      const midpoint = window.innerHeight / 2;
      let current = 0;
      items.forEach((item, index) => { if (item.getBoundingClientRect().top <= midpoint) current = index; });
      items.forEach((item, index) => item.classList.toggle('story-pending', media.matches && index > current));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    media.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      media.removeEventListener('change', schedule);
      sections().forEach(item => item.classList.remove('story-pending'));
    };
  }, [phase]);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({ mobile: '(max-width: 800px) and (prefers-reduced-motion: no-preference)', desktop: '(min-width: 801px) and (prefers-reduced-motion: no-preference)' }, ({ conditions }) => {
      const context = gsap.context(() => {
        const mobile = conditions.mobile;
        gsap.utils.toArray('.chapter').forEach(chapter => {
          const photo = chapter.querySelector('.chapter-photo img');
          if (photo) gsap.fromTo(photo, { scale: mobile ? 1.12 : 1.02, yPercent: mobile ? -4 : 0 }, { scale: mobile ? 1.22 : 1.16, yPercent: mobile ? 4 : 0, ease: 'none', scrollTrigger: { trigger: chapter, start: 'top bottom', end: 'bottom top', scrub: true } });
          const copy = chapter.querySelector('.chapter-copy');
          gsap.fromTo(copy, { y: mobile ? 48 : 38, x: mobile ? (copy.classList.contains('right') ? 18 : -18) : 0 }, { y: mobile ? -32 : -25, x: 0, ease: 'none', scrollTrigger: { trigger: chapter, start: 'top bottom', end: 'bottom top', scrub: true } });
          const pieces = copy.querySelectorAll('.chapter-number, h2, .chapter-body p');
          gsap.from(pieces, { y: mobile ? 42 : 24, opacity: 0.25, duration: mobile ? 1 : 0.8, stagger: 0.12, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: copy, start: 'top 88%', once: true } });
        });
        gsap.to('.progress-bar', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true } });
        gsap.utils.toArray('.numbers-list [data-count]').forEach(element => {
          const target = Number(element.dataset.count);
          const count = { value: 0 };
          ScrollTrigger.create({ trigger: element, start: 'top 90%', once: true, onEnter: () => {
            gsap.to(count, { value: target, duration: 1.7, ease: 'power2.out', onUpdate: () => { element.textContent = Math.round(count.value); } });
          } });
        });
        const contentSelector = '.story-opening > p, .story-opening h2, .story-opening > span, .services-panel > .chapter-number, .services-panel h2, .services-panel > p, .service, .moment-intro > *, .moment-grid figure, .experience-copy p, .crew-numbers > div:first-child > *, .numbers-list > div, .filmstrip-message > *, .founder-copy > *, .contact > div:first-child > *, .contact-details > *, .footer-intro > *, .footer-column, .footer-word, .footer-bottom > *';
        gsap.utils.toArray(contentSelector).forEach(element => {
          gsap.from(element, { y: 26, opacity: 0.3, duration: 0.8, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: element, start: 'top 94%', once: true } });
        });
        gsap.utils.toArray('.services-photo img, .moment-grid img, .filmstrip img, .founder-photo img').forEach(photo => {
          gsap.from(photo, { scale: 1.05, opacity: 0.65, duration: 1, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: photo, start: 'top 94%', once: true } });
        });
      }, root);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);
  return <div ref={root} id="top">
    <a className="skip" href="#story">Skip to the story</a>
    {announcement && phase === 'upcoming' && <div className="announcement"><Link to={`/events/${event.slug}`}>{event.name.toUpperCase()} · {event.bannerDate} · {event.shortVenue.toUpperCase()} <span>EXPLORE EVENT <Arrow direction="upRight"/></span></Link><button onClick={() => setAnnouncement(false)} aria-label="Dismiss event announcement">×</button></div>}<header className={`header ${announcement && phase === 'upcoming' ? 'with-announcement' : ''}`}><Brand/><button className="menu-toggle" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'} <span>{menu ? '×' : '+'}</span></button><nav id="nav" className={menu ? 'nav open' : 'nav'} aria-label="Main navigation"><a href="#story" onClick={() => setMenu(false)}>Our story</a><a href="#services" onClick={() => setMenu(false)}>What we do</a><details className="nav-events"><summary>Events</summary><div><Link to="/events" onClick={() => setMenu(false)}>Upcoming events</Link><a href="#experience" onClick={() => setMenu(false)}>Previous events</a></div></details><a href="#experience" onClick={() => setMenu(false)}>Our experience</a><a href="#contact" onClick={() => setMenu(false)}>Contact</a><a className="nav-cta" href="https://wa.me/917225922802">Hire our crew <Arrow direction="upRight"/></a></nav><div className="progress"><div className="progress-bar"/></div></header>
    <main className="story-main">
      <HeroSlider/>
      <FeaturedEvent/>
      <div className="story-opening" id="story"><p>Before the lights turn on.<br/>Before the first guest arrives.</p><h2>There is a <em>crew.</em></h2><span>THIS IS THEIR STORY <Arrow direction="down"/></span></div>
      <Chapter className="chapter-plan" number="01" image="/images/hero-experience-optimized.webp" alt="Crew member at an outdoor concert venue" position="center 50%" title={<>First, there is<br/><em>a plan.</em></>}><p>Every event starts with an idea. A concert, a wedding or a company event. Then comes the big question: who will make it happen?</p><p>That is where CrewX comes in.</p></Chapter>
      <Chapter className="chapter-team" number="02" image="/images/hero-join-optimized.webp" alt="Event crew standing together at a venue" align="right" title={<>We bring the<br/><em>team together.</em></>}><p>Tell us your event date, place and what you need. We find the right people, explain the work and get them ready.</p><p>From Bhopal to Indore and across Madhya Pradesh, we are ready to help.</p></Chapter>
      <section className="services-story" id="services"><div className="services-photo"><img src="/images/services-event-gear-optimized.webp" alt="AI-edited backstage scene with two people working, radios and event equipment" loading="lazy"/></div><div className="services-panel"><span className="chapter-number">03 <span> / </span> EVERY ROLE MATTERS</span><h2>There is a job<br/><em>for every crew.</em></h2><p>Every event is different. Choose a role to see how we can help.</p><div className="service-list">{services.map(([title,description],i)=><div className="service" key={title}><button onClick={()=>setSelected(selected===i?-1:i)} aria-expanded={selected===i}><span>{title}</span><span className="service-symbol">{selected===i?'−':'+'}</span></button>{selected===i&&<p>{description}</p>}</div>)}</div></div></section>
      <Chapter number="04" image="/images/gallery-4-optimized.webp" alt="Event team together backstage" title={<>Behind the scenes,<br/><em>we get to work.</em></>}><p>From backstage to the front gate, our people work as one team. We help with setup, food, tickets, guests and everything in between.</p><p>We stay in touch with you as the day unfolds.</p></Chapter>
      <Chapter className="showtime" number="05" image="/images/showtime-optimized.webp" alt="AI-enhanced concert scene with performers under a spotlight" position="center 60%" align="right" title={<>Then the lights<br/><em>come on.</em></>}><p>The doors open. The music starts. Your guests arrive. While they enjoy the moment, we are there to help things run smoothly.</p></Chapter>
      <section className="moment" id="experience"><div className="moment-intro"><span className="chapter-number">06 <span> / </span> MOMENTS WE HAVE SHARED</span><h2>Moments<br/><em>we know.</em></h2><p>Our team and leaders have worked with other event companies on concerts and events. Each one has taught us the value of a good crew.</p></div><div className="moment-grid"><figure><img src="/images/adani-event-optimized.webp" alt="People on stage at Adani Grahlaxmi Utsav" loading="lazy"/><figcaption><strong>Adani Grahlaxmi Utsav</strong><span>Mumbai · Crew and event support</span></figcaption></figure><figure><img src="/images/gallery-2-optimized.webp" alt="Two people together at an event" loading="lazy"/><figcaption><strong>People and moments</strong><span>Working together at events</span></figcaption></figure></div>{phase === 'completed' && <div className="past-event"><span>PREVIOUS EVENT · BHOPAL</span><Link to={`/events/${event.slug}`}><strong>Nucleya Live</strong> <Arrow direction="upRight"/></Link><p>31 December 2026 · Bittan Market Ground</p></div>}<div className="experience-copy"><p>Our team's experience also includes <strong>Diljit Dosanjh Live</strong> and <strong>Anuv Jain Live</strong> in Indore. We have worked with teams from BMS Live, AtomX and Buzz Events.</p><p>These are experiences of our team and leaders, including work with other companies. They are not presented as events run by CrewX on its own.</p></div></section>
      <section className="crew-numbers" aria-labelledby="numbers-heading"><div><span className="chapter-number">OUR CREW, OUR REACH</span><h2 id="numbers-heading">Together, we<br/><em>go further.</em></h2><p>More people, more places and more events brought to life.</p><a className="community-link" href={volunteerCommunityUrl} target="_blank" rel="noopener noreferrer">Join our volunteer community on WhatsApp <Arrow direction="upRight"/></a></div><div className="numbers-list"><div><strong aria-label="300 plus"><span data-count="300" aria-hidden="true">300</span><span aria-hidden="true">+</span></strong><p>volunteers in our community</p></div><div><strong aria-label="12 plus"><span data-count="12" aria-hidden="true">12</span><span aria-hidden="true">+</span></strong><p>districts served across Madhya Pradesh</p></div><div><strong aria-label="56 plus"><span data-count="56" aria-hidden="true">56</span><span aria-hidden="true">+</span></strong><p>happy clients</p></div></div></section>
      <Chapter number="07" image="/images/event-crew-optimized.webp" alt="Event crew gathered together at a venue" position="center 45%" title={<>The best part?<br/><em>The people.</em></>}><p>A good crew looks out for one another. We believe in showing up, working together and helping wherever we are needed.</p></Chapter>
      <section className="filmstrip" aria-label="More moments from events"><figure><img src="/images/gallery-5-optimized.webp" alt="Team taking a group photo" loading="lazy"/></figure><div className="filmstrip-message"><span>THE PEOPLE BEHIND THE MOMENT</span><h2>Different events.<br/><em>One team.</em></h2><p>Every event brings new people, new places and new challenges. Our crew comes together to help with the work, support each other and keep the day moving.</p><p>From the first setup to the final pack-up, we are proud to be part of the team behind the moment.</p><a href="#contact">Work with our crew <Arrow direction="upRight"/></a></div></section>
      <section className="founder"><div className="founder-copy"><span className="chapter-number">08 <span> / </span> THE PERSON BEHIND CREWX</span><h2>People first.<br/><em>Always.</em></h2><p>CrewX was built around a simple idea: good people make great events happen.</p><p>We believe in working together, showing up on time and helping each other do our best.</p></div><div className="founder-photo"><img src="/images/founder-optimized.webp" alt="Founder of CrewX" loading="lazy"/></div></section>
      <section className="contact" id="contact"><div><span className="chapter-number">YOUR STORY STARTS HERE</span><h2>Let's make your<br/><em>event happen.</em></h2><p>Planning an event? Tell us what you need. We would love to help.</p><a className="button button-dark" href="https://wa.me/917225922802">Chat on WhatsApp <span><Arrow direction="upRight"/></span></a></div><div className="contact-details"><p>Based in Bhopal.<br/>Working across Madhya Pradesh.</p><a href="tel:+917225922802">+91 72259 22802 <Arrow direction="upRight"/></a><a href="mailto:er.adnankh@gmail.com">er.adnankh@gmail.com <Arrow direction="upRight"/></a><a href="https://www.instagram.com/team.crewx/">Instagram <Arrow direction="upRight"/></a></div></section>
    </main><footer><div className="footer-main"><div className="footer-intro"><Brand/><p>Behind every great event,<br/>there's a great crew.</p><p>Event crew and on-ground support for the people who make events happen.</p></div><div className="footer-column"><h2>Explore</h2><a href="#story">Our story</a><a href="#services">What we do</a><a href="#experience">Our experience</a><a href="#contact">Contact us</a><a href={volunteerCommunityUrl} target="_blank" rel="noopener noreferrer">Volunteer WhatsApp community <Arrow direction="upRight"/></a></div><div className="footer-column"><h2>Our services</h2><a href="#services">Crew & volunteers</a><a href="#services">Stage & production</a><a href="#services">Tickets & guest care</a><a href="#services">Food & event support</a></div><div className="footer-column"><h2>Get in touch</h2><p>Bhopal, Madhya Pradesh<br/>Serving across Madhya Pradesh</p><a href="tel:+917225922802">+91 72259 22802 <Arrow direction="upRight"/></a><a href="mailto:er.adnankh@gmail.com">er.adnankh@gmail.com <Arrow direction="upRight"/></a><a href="https://www.instagram.com/team.crewx/">Instagram <Arrow direction="upRight"/></a><a href="https://wa.me/917225922802">WhatsApp <Arrow direction="upRight"/></a></div></div><div className="footer-word" aria-label="CrewX">crew<span>X</span></div><div className="footer-bottom"><span>© {new Date().getFullYear()} CREWX WORKFORCE SOLUTION</span><span>POWERING EVENTS. EMPOWERING PEOPLE.</span><a href="#top">Back to top <Arrow direction="up"/></a></div></footer>
  </div>;
}

const pageMetadata = {
  '/': ['CrewX Workforce Solution | Event Crew in Bhopal', 'CrewX Workforce Solution provides event crew, volunteers and on-ground support in Bhopal, Indore and across Madhya Pradesh.'],
  '/events': ['Events in Bhopal | CrewX Workforce Solution', 'Explore CrewX event updates, including Nucleya Live Bhopal on 31 December 2026.'],
  '/events/nucleya-live-bhopal': ['Nucleya Live Bhopal 2026 | New Year Event | CrewX', 'Nucleya Live in Bhopal on 31 December 2026: explore the planned New Year event, venue, lineup and ticket information.'],
  '/join': ['Join the Crew | CrewX Workforce Solution', 'Join the CrewX event crew network in Bhopal and tell us about your event experience.'],
};
function PageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const [title, description] = pageMetadata[pathname] || pageMetadata['/'];
    document.title = title;
    document.querySelector('meta[name="description"]').setAttribute('content', description);
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = `https://teamcrewx.vercel.app${pageMetadata[pathname] ? pathname : '/'}`;
  }, [pathname]);
  return null;
}

function ScrollReset() { const { pathname, hash } = useLocation(); useEffect(() => { if (hash) { requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView()); } else { window.scrollTo(0, 0); } }, [pathname, hash]); return null; }

createRoot(document.getElementById('root')).render(<BrowserRouter><PageMetadata/><ScrollReset/><Routes><Route path='/' element={<App/>}/><Route path='/events' element={<EventsPage/>}/><Route path='/events/nucleya-live-bhopal' element={<EventDetails/>}/><Route path='/join' element={<JoinPage/>}/></Routes></BrowserRouter>);
















