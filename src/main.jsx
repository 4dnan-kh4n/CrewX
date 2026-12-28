import VendorPortal from './pages/VendorPortal';
import { useSiteContent, SiteContentProvider } from "./content/SiteContent";
import VolunteerForm from './pages/VolunteerForm';
import { BlogIndex, BlogArticle } from './pages/Blog';
import { publicBlogPosts } from './content/blogPosts';
import ClickFeedback from './components/ClickFeedback';
import ScrollManager from './components/ScrollManager';
import AdminPage from "./pages/Admin";import ResetPassword from "./pages/ResetPassword";import Arrow from './components/Arrow';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './style.css';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import HeroSlider from './components/HeroSlider';
import { EventsPage, JoinPage, PastEventsPage } from './pages/Events';

gsap.registerPlugin(ScrollTrigger);

function Brand() {const { value: contentValue } = useSiteContent();return <a className="brand" href={contentValue("field_0001")} aria-label="CrewX home">{contentValue("field_0002")}<span>{contentValue("field_0003")}</span><small>{contentValue("field_0004")}</small></a>;}
function Chapter({ id, image, alt, number, title, children, align = 'left', position = 'center', className = '' }) {const { value: contentValue } = useSiteContent();
  return <section id={id} className={`chapter ${className}`}>
    <div className="chapter-sticky"><div className="chapter-photo">{image && <picture>{['/images/hero-experience-optimized.webp','/images/hero-join-optimized.webp','/images/showtime-optimized.webp','/images/event-crew-optimized.webp'].includes(image) && <source media="(max-width: 800px)" srcSet={image.replace(/\.webp$/, '-mobile.webp')} />}<img src={image} alt={alt} loading="eager" fetchPriority="low" decoding="async" style={{ objectPosition: position }} /></picture>}</div><div className="chapter-shade" />
      <div className={`chapter-copy ${align}`}><span className="chapter-number">{number} <span> / </span>{contentValue("field_0005")}</span><h2>{title}</h2><div className="chapter-body">{children}</div></div>
      <div className="chapter-footer"><span>{contentValue("field_0006")}</span><span>{contentValue("field_0007")}<Arrow direction="down" /></span></div>
    </div>
  </section>;
}
function App() {const { value: contentValue, content } = useSiteContent();
  const root = useRef(null);
  const [menu, setMenu] = useState(false);
  const [selected, setSelected] = useState(-1);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 800px) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    const sections = () => [...(root.current?.querySelector('main')?.children || [])];
    const update = () => {
      frame = 0;
      const items = sections();
      const midpoint = window.innerHeight / 2;
      let current = 0;
      items.forEach((item, index) => {if (item.getBoundingClientRect().top <= midpoint) current = index;});
      items.forEach((item, index) => item.classList.toggle('story-pending', media.matches && index > current));
    };
    const schedule = () => {if (!frame) frame = requestAnimationFrame(update);};
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    media.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      media.removeEventListener('change', schedule);
      sections().forEach((item) => item.classList.remove('story-pending'));
    };
  }, []);
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add({ mobile: '(max-width: 800px) and (prefers-reduced-motion: no-preference)', desktop: '(min-width: 801px) and (prefers-reduced-motion: no-preference)' }, ({ conditions }) => {
      const context = gsap.context(() => {
        const mobile = conditions.mobile;
        gsap.utils.toArray('.chapter').forEach((chapter) => {
          const photo = chapter.querySelector('.chapter-photo img');
          if (photo) gsap.fromTo(photo, { scale: mobile ? 1.12 : 1.02, yPercent: mobile ? -4 : 0 }, { scale: mobile ? 1.22 : 1.16, yPercent: mobile ? 4 : 0, ease: 'none', scrollTrigger: { trigger: chapter, start: 'top bottom', end: 'bottom top', scrub: true } });
          const copy = chapter.querySelector('.chapter-copy');
          gsap.fromTo(copy, { y: mobile ? 48 : 38, x: mobile ? copy.classList.contains('right') ? 18 : -18 : 0 }, { y: mobile ? -32 : -25, x: 0, ease: 'none', scrollTrigger: { trigger: chapter, start: 'top bottom', end: 'bottom top', scrub: true } });
          const pieces = copy.querySelectorAll('.chapter-number, h2, .chapter-body p');
          gsap.from(pieces, { y: mobile ? 42 : 24, opacity: 0.25, duration: mobile ? 1 : 0.8, stagger: 0.12, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: copy, start: 'top 88%', once: true } });
        });
        gsap.to('.progress-bar', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: true } });
        gsap.utils.toArray('.numbers-list [data-count]').forEach((element) => {
          const target = Number(element.dataset.count);
          const count = { value: 0 };
          ScrollTrigger.create({ trigger: element, start: 'top 90%', once: true, onEnter: () => {
              gsap.to(count, { value: target, duration: 1.7, ease: 'power2.out', onUpdate: () => {element.textContent = Math.round(count.value);} });
            } });
        });
        const contentSelector = '.story-opening > p, .story-opening h2, .story-opening > span, .services-panel > .chapter-number, .services-panel h2, .services-panel > p, .service, .moment-intro > *, .moment-grid figure, .experience-copy p, .crew-numbers > div:first-child > *, .numbers-list > div, .filmstrip-message > *, .founder-copy > *, .contact > div:first-child > *, .contact-details > *, .footer-intro > *, .footer-column, .footer-word, .footer-bottom > *';
        gsap.utils.toArray(contentSelector).forEach((element) => {
          gsap.from(element, { y: 26, opacity: 0.3, duration: 0.8, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: element, start: 'top 94%', once: true } });
        });
        gsap.utils.toArray('.services-photo img, .moment-grid img, .filmstrip img, .founder-photo img').forEach((photo) => {
          gsap.from(photo, { scale: 1.05, opacity: 0.65, duration: 1, ease: 'power2.out', immediateRender: false, scrollTrigger: { trigger: photo, start: 'top 94%', once: true } });
        });
      }, root);
      return () => context.revert();
    });
    return () => media.revert();
  }, [content]);
  return <div ref={root} id="top">
    <a className="skip" href={contentValue("field_0008")}>{contentValue("field_0009")}</a>
    <header className="header"><Brand /><button className="menu-toggle" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>{menu ? contentValue('menu_close') : contentValue('menu_open')} <span>{menu ? '×' : '+'}</span></button><nav id="nav" className={menu ? 'nav open' : 'nav'} aria-label="Main navigation"><a href={contentValue("field_0010")} onClick={() => setMenu(false)}>{contentValue("field_0011")}</a><a href={contentValue("field_0012")} onClick={() => setMenu(false)}>{contentValue("field_0013")}</a><details className="nav-events"><summary>{contentValue("field_0014")}</summary><div><Link to="/events" onClick={() => setMenu(false)}>{contentValue("field_0015")}</Link><Link to="/events/past" onClick={() => setMenu(false)}>{contentValue("field_0016")}</Link></div></details><Link to="/blog" onClick={() => setMenu(false)}>Blog</Link><a href={contentValue("field_0017")} onClick={() => setMenu(false)}>{contentValue("field_0018")}</a><a href={contentValue("field_0019")} onClick={() => setMenu(false)}>{contentValue("field_0020")}</a><a className="nav-cta" href={contentValue("field_0021")}>{contentValue("field_0022")}<Arrow direction="upRight" /></a></nav><div className="progress"><div className="progress-bar" /></div></header>
    <main className="story-main">
      <HeroSlider />
      <div className="story-opening" id="story"><p>{contentValue("field_0023")}<br />{contentValue("field_0024")}</p><h2>{contentValue("field_0025")}<em>{contentValue("field_0026")}</em></h2><p>{contentValue("field_0027")}</p><span>{contentValue("field_0028")}<Arrow direction="down" /></span></div>
      <Chapter className="chapter-plan" number="01" image={contentValue("field_0029")} alt={contentValue("field_0030")} position="center 50%" title={<>{contentValue("field_0031")}<br /><em>{contentValue("field_0032")}</em></>}><p>{contentValue("field_0033")}</p><p>{contentValue("field_0034")}</p></Chapter>
      <Chapter className="chapter-team" number="02" image={contentValue("field_0035")} alt={contentValue("field_0036")} align="right" title={<>{contentValue("field_0037")}<br /><em>{contentValue("field_0038")}</em></>}><p>{contentValue("field_0039")}</p><p>{contentValue("field_0040")}</p></Chapter>
      <section className="services-story" id="services"><div className="services-photo"><img src={contentValue("field_0041")} alt={contentValue("field_0042")} loading="eager" fetchPriority="low" /></div><div className="services-panel"><span className="chapter-number">03 <span> / </span>{contentValue("field_0043")}</span><h2>{contentValue("field_0044")}<br /><em>{contentValue("field_0045")}</em></h2><p>{contentValue("field_0046")}</p><div className="service-list">{content.services.map(([title, description], i) => <div className="service" key={title}><button onClick={() => setSelected(selected === i ? -1 : i)} aria-expanded={selected === i}><span>{title}</span><span className="service-symbol">{selected === i ? '−' : '+'}</span></button>{selected === i && <p>{description}</p>}</div>)}</div></div></section>
      <Chapter number="04" image={contentValue("field_0047")} alt={contentValue("field_0048")} title={<>{contentValue("field_0049")}<br /><em>{contentValue("field_0050")}</em></>}><p>{contentValue("field_0051")}</p><p>{contentValue("field_0052")}</p></Chapter>
      <Chapter className="showtime" number="05" image={contentValue("field_0053")} alt={contentValue("field_0054")} position="center 60%" align="right" title={<>{contentValue("field_0055")}<br /><em>{contentValue("field_0056")}</em></>}><p>{contentValue("field_0057")}</p></Chapter>
      <section className="moment" id="experience"><div className="moment-intro"><span className="chapter-number">06 <span> / </span>{contentValue("field_0058")}</span><h2>{contentValue("field_0059")}<br /><em>{contentValue("field_0060")}</em></h2><p>{contentValue("field_0061")}</p></div><div className="experience-card"><span>{contentValue("field_0062")}</span><p>{contentValue("field_0063")}</p><Link to="/events/past">{contentValue("field_0064")}<Arrow direction="upRight" /></Link></div><div className="experience-copy"><p>{contentValue("field_0065")}<strong>{contentValue("field_0066")}</strong>{contentValue("field_0067")}<strong>{contentValue("field_0068")}</strong>{contentValue("field_0069")}</p><p>{contentValue("field_0070")}</p></div></section>
      <section className="crew-numbers" aria-labelledby="numbers-heading"><div><span className="chapter-number">{contentValue("field_0071")}</span><h2 id="numbers-heading">{contentValue("field_0072")}<br /><em>{contentValue("field_0073")}</em></h2><p>{contentValue("field_0074")}</p><a className="community-link" href={contentValue('volunteer_link')} target="_blank" rel="noopener noreferrer">{contentValue("field_0075")}<Arrow direction="upRight" /></a></div><div className="numbers-list"><div><strong aria-label={`${contentValue("volunteers_count")} plus`}><span data-count={contentValue("volunteers_count")} aria-hidden="true">{contentValue("volunteers_count")}</span><span aria-hidden="true">+</span></strong><p>{contentValue("field_0076")}</p></div><div><strong aria-label={`${contentValue("districts_count")} plus`}><span data-count={contentValue("districts_count")} aria-hidden="true">{contentValue("districts_count")}</span><span aria-hidden="true">+</span></strong><p>{contentValue("field_0077")}</p></div><div><strong aria-label={`${contentValue("clients_count")} plus`}><span data-count={contentValue("clients_count")} aria-hidden="true">{contentValue("clients_count")}</span><span aria-hidden="true">+</span></strong><p>{contentValue("field_0078")}</p></div></div></section>
      <Chapter number="07" image={contentValue("field_0079")} alt={contentValue("field_0080")} position="center 45%" title={<>{contentValue("field_0081")}<br /><em>{contentValue("field_0082")}</em></>}><p>{contentValue("field_0083")}</p></Chapter>
      <section className="filmstrip" aria-label="More moments from events"><figure><img src={contentValue("field_0084")} alt={contentValue("field_0085")} loading="eager" fetchPriority="low" /></figure><div className="filmstrip-message"><span>{contentValue("field_0086")}</span><h2>{contentValue("field_0087")}<br /><em>{contentValue("field_0088")}</em></h2><p>{contentValue("field_0089")}</p><p>{contentValue("field_0090")}</p><a href={contentValue("field_0091")}>{contentValue("field_0092")}<Arrow direction="upRight" /></a></div></section>
      <section className="founder"><div className="founder-copy"><span className="chapter-number">08 <span> / </span>{contentValue("field_0093")}</span><h2>{contentValue("field_0094")}<br /><em>{contentValue("field_0095")}</em></h2><p>{contentValue("field_0096")}</p><p>{contentValue("field_0097")}</p><p>{contentValue("field_0098")}</p><p><strong>{contentValue("field_0099")}</strong><br />{contentValue("field_0100")}</p></div><div className="founder-photo"><img src={contentValue("field_0101")} alt={contentValue("field_0102")} loading="eager" fetchPriority="low" /></div></section>
      <section className="contact" id="contact"><div><span className="chapter-number">{contentValue("field_0103")}</span><h2>{contentValue("field_0104")}<br /><em>{contentValue("field_0105")}</em></h2><p>{contentValue("field_0106")}</p><a className="button button-dark" href={contentValue("field_0107")}>{contentValue("field_0108")}<span><Arrow direction="upRight" /></span></a></div><div className="contact-details"><p>{contentValue("field_0109")}<br />{contentValue("field_0110")}</p><a href={contentValue("field_0111")}>{contentValue("field_0112")}<Arrow direction="upRight" /></a><a href={contentValue("field_0113")}>{contentValue("field_0114")}<Arrow direction="upRight" /></a></div></section>
    </main><footer><div className="footer-main"><div className="footer-intro"><Brand /><p>{contentValue("field_0115")}<br />{contentValue("field_0116")}</p><p>{contentValue("field_0117")}</p></div><div className="footer-column"><h2>{contentValue("field_0118")}</h2><a href={contentValue("field_0119")}>{contentValue("field_0120")}</a><a href={contentValue("field_0121")}>{contentValue("field_0122")}</a><a href={contentValue("field_0123")}>{contentValue("field_0124")}</a><a href={contentValue("field_0125")}>{contentValue("field_0126")}</a><Link to="/blog">Blog</Link><a href={contentValue('volunteer_link')} target="_blank" rel="noopener noreferrer">{contentValue("field_0127")}<Arrow direction="upRight" /></a></div><div className="footer-column"><h2>{contentValue("field_0128")}</h2><a href={contentValue("field_0129")}>{contentValue("field_0130")}</a><a href={contentValue("field_0131")}>{contentValue("field_0132")}</a><a href={contentValue("field_0133")}>{contentValue("field_0134")}</a><a href={contentValue("field_0135")}>{contentValue("field_0136")}</a></div><div className="footer-column"><h2>{contentValue("field_0137")}</h2><p>{contentValue("field_0138")}<br />{contentValue("field_0139")}</p><a href={contentValue("field_0140")}>{contentValue("field_0141")}<Arrow direction="upRight" /></a><a href={contentValue("field_0142")}>{contentValue("field_0143")}<Arrow direction="upRight" /></a></div></div><div className="footer-word" aria-label="CrewX">{contentValue("field_0144")}<span>{contentValue("field_0145")}</span></div><div className="footer-bottom"><span>© {new Date().getFullYear()}{contentValue("field_0146")}</span><span>{contentValue("field_0147")}</span><a href={contentValue("field_0148")}>{contentValue("field_0149")}<Arrow direction="up" /></a><Link to="/admin">Admin</Link></div></footer>
  </div>;
}

function NotFoundPage() {
  return <main className="admin-login"><div className="admin-login-box"><Link to="/" className="admin-brand">crew<span>X</span></Link><h1>Page not found</h1><p>We couldn’t find that page. You can return to the homepage.</p><Link className="button" to="/">Back to homepage <Arrow direction="upRight" /></Link></div></main>;
}

const pageMetadata = {
  '/': ['CrewX | Event Manpower & On-Ground Support in Bhopal & Indore', 'CrewX Workforce Solutions & Events provides experienced event manpower, volunteers, production, hospitality and on-ground event support across Bhopal and Indore.'],
  '/events': ['Events in Bhopal | CrewX Workforce Solution', 'Find CrewX event and crew opportunity updates in Bhopal and across Madhya Pradesh.'],
  '/events/past': ['Past Events | CrewX Workforce Solution', 'Explore the concerts and events our team has supported in Indore and Mumbai.'],
  '/blog': ['Event Planning & Volunteer Guides | CrewX Blog', 'Practical guides to event staffing, volunteering and event operations in Bhopal and beyond.'],
  '/join': ['Join the Crew | CrewX Workforce Solution', 'Join the CrewX event crew network in Bhopal and tell us about your event experience.']
};
function PageMetadata() {
  const { pathname } = useLocation();
  const { value: contentValue, content, loading } = useSiteContent();
  useEffect(() => {
    const normalizedPath = pathname.replace(/\/+$/, '') || '/';
    const isArticle = normalizedPath.startsWith('/blog/');
    const isUnknown = !pageMetadata[normalizedPath] && !isArticle && !['/admin','/admin/reset-password','/vendor','/events/nucleya-live-bhopal'].includes(normalizedPath) && !/^\/apply\/[^/]+$/.test(normalizedPath);
    const article = isArticle ? publicBlogPosts(content.blogPosts).find(post => normalizedPath === `/blog/${post.slug}`) : null;
    if (isArticle && !article && loading) return;
    const [title, description] = article ? [`${article.title} | CrewX Blog`, article.excerpt || 'Practical event guidance from CrewX.'] : isArticle ? ['Article not found | CrewX', 'This article is not available.'] : pathname === '/' ? [contentValue('seo_home_title'), contentValue('seo_home_description')] : pathname.startsWith('/apply/') ? ['Volunteer registration | CrewX', 'Register to join the event crew.'] : pathname.startsWith('/vendor') ? ['Vendor portal | CrewX', 'Private event volunteer review.'] : pathname.startsWith('/admin') ? ['Admin | CrewX', 'CrewX website administration.'] : isUnknown ? ['Page not found | CrewX', 'This page is not available.'] : pageMetadata[normalizedPath] || pageMetadata['/'];
    document.title = title;
    document.querySelector('meta[name="description"]').setAttribute('content', description);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description);
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {canonical = document.createElement('link');canonical.rel = 'canonical';document.head.appendChild(canonical);}
    canonical.href = `https://teamcrewx.vercel.app${pageMetadata[normalizedPath] || isArticle ? normalizedPath : '/'}`;
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonical.href);
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
    robots.content = (pathname.startsWith('/admin') || pathname.startsWith('/vendor') || pathname.startsWith('/apply/') || isUnknown || (isArticle && !article)) ? 'noindex, nofollow' : 'index, follow';
    document.querySelector('meta[property="og:type"]')?.setAttribute('content', article ? 'article' : 'website');
  }, [pathname, contentValue, content.blogPosts, loading]);
  return null;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><SiteContentProvider><PageMetadata /><ScrollManager /><ClickFeedback /><Routes><Route path='/' element={<App />} /><Route path='/blog' element={<BlogIndex />} /><Route path='/blog/:slug' element={<BlogArticle />} /><Route path='/events' element={<EventsPage />} /><Route path='/events/past' element={<PastEventsPage />} /><Route path='/events/nucleya-live-bhopal' element={<Navigate to='/events' replace />} /><Route path='/apply/:formId' element={<VolunteerForm />} /><Route path='/join' element={<JoinPage />} /><Route path='/vendor' element={<VendorPortal />} /><Route path='/admin' element={<AdminPage />} /><Route path='/admin/reset-password' element={<ResetPassword />} /><Route path='*' element={<NotFoundPage />} /></Routes></SiteContentProvider></BrowserRouter>);
