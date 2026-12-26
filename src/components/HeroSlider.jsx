import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import Arrow from './Arrow';
import { useSiteContent } from '../content/SiteContent';

export default function HeroSlider() {
  const copy = useRef(null);
  const { value } = useSiteContent();
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const context = gsap.context(() => gsap.fromTo('.slide-reveal', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.075, ease: 'power2.out' }), copy);
      return () => context.revert();
    }
  }, []);
  return <section className="hero hero-slider" aria-label="CrewX highlights">
    <div className="slider-image active" aria-hidden="true"><svg aria-hidden="true" focusable="false" width="0" height="0" className="hero-image-filter"><defs><filter id="hero-image-sharpen" colorInterpolationFilters="sRGB"><feConvolveMatrix order="3" kernelMatrix="0 -0.15 0 -0.15 1.6 -0.15 0 -0.15 0" preserveAlpha="true" edgeMode="duplicate" /></filter></defs></svg><picture><source media="(max-width: 800px)" srcSet={value('hero_mobile')}/><img src={value('hero_image')} alt="" fetchPriority="high" loading="eager" decoding="async"/></picture></div>
    <div className="hero-shade"/><div className="slider-stage"><div className="hero-copy slider-copy is-current" ref={copy}><p className="eyebrow slide-reveal">{value('hero_label')}</p><h1><span className="headline-line slide-reveal">{value('hero_title_1')}</span><span className="headline-line slide-reveal"><em>{value('hero_title_2')}</em></span></h1><p className="slide-description slide-reveal">{value('hero_description')}</p><div className="slide-actions slide-reveal"><a href={value('hero_primary_link')} className="button">{value('hero_primary_label')} <span><Arrow direction="upRight"/></span></a><a href={value('hero_secondary_link')} className="hero-secondary">{value('hero_secondary_label')} <Arrow direction="upRight"/></a></div></div></div>
  </section>;
}
