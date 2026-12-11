import Arrow from './Arrow';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { heroSlides } from '../data/heroSlides';
import { event } from '../data/event';
import { EventCountdown } from './EventCountdown';
import { useCountdown } from '../hooks/useCountdown';

function Destination({ to, className, children }) {
  return to.startsWith('/') ? <Link to={to} className={className}>{children}</Link> : <a href={to} className={className}>{children}</a>;
}
export default function HeroSlider() {
  const { phase } = useCountdown(event);
  const slides = phase === 'upcoming' ? heroSlides : heroSlides.filter(slide => !slide.event);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(!document.hidden);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(true);
  const [focused, setFocused] = useState(false);
  const hero = useRef(null);
  const copy = useRef(null);
  const busy = useRef(false);
  const timer = useRef(null);
  const touch = useRef(null);
  const current = Math.min(index, slides.length - 1);
  const auto = playing && !reduced && visible && inView && !hovered && !focused;
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(query.matches);
    const visibility = () => setVisible(!document.hidden);
    query.addEventListener('change', change); document.addEventListener('visibilitychange', visibility);
    return () => { query.removeEventListener('change', change); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => {
    if (!reduced && copy.current) {
      const context = gsap.context(() => gsap.fromTo('.slide-reveal', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.075, ease: 'power2.out' }), copy);
      return () => context.revert();
    }
  }, [current, reduced]);
  function go(next) {
    if (busy.current || next === current) return;
    clearTimeout(timer.current);
    const target = (next + slides.length) % slides.length;
    if (reduced) { setIndex(target); return; }
    busy.current = true;
    gsap.to(copy.current, { opacity: 0, y: -24, duration: 0.26, ease: 'power2.in', onComplete: () => { gsap.set(copy.current, { clearProps:'opacity,transform' }); busy.current = false; setIndex(target); } });
  }
  useEffect(() => { if (auto) timer.current = setTimeout(() => go((current + 1) % slides.length), 4000); return () => clearTimeout(timer.current); }, [auto, current, slides.length]);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(hero.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => () => { if (copy.current) gsap.killTweensOf(copy.current); }, []);
  return <section ref={hero} className="hero hero-slider" aria-roledescription="carousel" aria-label="CrewX highlights" onMouseEnter={() => { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setHovered(true); }} onMouseLeave={e => { setHovered(false); e.currentTarget.style.setProperty('--pointer-x', '0px'); e.currentTarget.style.setProperty('--pointer-y', '0px'); }} onMouseMove={e => { if (window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--pointer-x', String(((e.clientX-r.left)/r.width-.5)*14) + 'px'); e.currentTarget.style.setProperty('--pointer-y', String(((e.clientY-r.top)/r.height-.5)*10) + 'px'); } }} onFocusCapture={() => setFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }} onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); go((current+1)%slides.length); } if (e.key === 'ArrowLeft') { e.preventDefault(); go((current-1+slides.length)%slides.length); } }} onTouchStart={e => { touch.current = e.touches[0].clientX; }} onTouchEnd={e => { if (touch.current === null) return; const delta = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(delta) > 55) go((current + (delta < 0 ? 1 : -1) + slides.length) % slides.length); }}>
    {slides.map((item,i)=><div className={`slider-image ${i===current?'active':''}`} key={item.label} aria-hidden="true"><picture>{item.mobileImage && <source media="(max-width: 800px)" srcSet={item.mobileImage}/>}<img src={item.image} alt="" fetchPriority={i===0?'high':'auto'} loading={i===0?'eager':'lazy'} decoding="async"/></picture></div>)}
    <div className="hero-shade"/><div className="slider-stage">{slides.map((item, i) => <div className={`hero-copy slider-copy ${i === current ? 'is-current' : ''}`} key={item.label} ref={i === current ? copy : null} aria-hidden={i !== current} inert={i !== current ? true : undefined} aria-live={i === current && focused ? 'polite' : 'off'}><p className="eyebrow slide-reveal">{item.label}</p>{item.highlight && <p className="slider-highlight slide-reveal">{item.highlight}</p>}<h1>{item.title}</h1><p className="slide-description slide-reveal">{item.description}</p>{item.details && <p className="slide-details slide-reveal">{item.details}</p>}{item.event && <div className="slide-reveal"><EventCountdown event={event}/></div>}<div className="slide-actions slide-reveal"><Destination to={item.primary[1]} className="button">{item.primary[0]} <span><Arrow direction="upRight"/></span></Destination><Destination to={item.secondary[1]} className="hero-secondary">{item.secondary[0]} <Arrow direction="upRight"/></Destination></div>{item.event && !event.artwork && <small className="concept-credit slide-reveal">Concept image · Official artwork coming soon</small>}</div>)}</div>
    <div className="slider-controls"><div className="slider-arrows"><button onClick={()=>go((current-1+slides.length)%slides.length)} aria-label="Previous slide"><Arrow direction="left"/></button><button onClick={()=>go((current+1)%slides.length)} aria-label="Next slide"><Arrow direction="right"/></button></div><div className="slider-dots" aria-label="Choose a slide">{slides.map((item,i)=><button key={item.label} onClick={()=>go(i)} aria-label={`Show slide ${i+1}: ${item.label}`} aria-current={i===current?'true':undefined}>{String(i+1).padStart(2,'0')}</button>)}</div><button className="slider-pause" onClick={()=>setPlaying(!playing)} disabled={reduced} aria-label={reduced ? 'Automatic slides disabled because reduced motion is enabled' : playing ? 'Pause automatic slides' : 'Play automatic slides'}>{playing?'Ⅱ':'▶'}</button><span className="slider-track"><span key={`${current}-${auto}`} className={auto?'running':''}/></span></div>
  </section>;
}







