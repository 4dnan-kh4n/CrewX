import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import Arrow from './Arrow';
import { heroSlides } from '../data/heroSlides';

export default function HeroSlider() {
  const copy = useRef(null);
  const slide = heroSlides[0];
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const context = gsap.context(() => gsap.fromTo('.slide-reveal', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.075, ease: 'power2.out' }), copy);
      return () => context.revert();
    }
  }, []);
  return <section className="hero hero-slider" aria-label="CrewX highlights">
    <div className="slider-image active" aria-hidden="true"><picture><source media="(max-width: 800px)" srcSet={slide.mobileImage}/><img src={slide.image} alt="" fetchPriority="high" loading="eager" decoding="async"/></picture></div>
    <div className="hero-shade"/><div className="slider-stage"><div className="hero-copy slider-copy is-current" ref={copy}><p className="eyebrow slide-reveal">{slide.label}</p><h1>{slide.title}</h1><p className="slide-description slide-reveal">{slide.description}</p><div className="slide-actions slide-reveal"><a href={slide.primary[1]} className="button">{slide.primary[0]} <span><Arrow direction="upRight"/></span></a><a href={slide.secondary[1]} className="hero-secondary">{slide.secondary[0]} <Arrow direction="upRight"/></a></div></div></div>
  </section>;
}
