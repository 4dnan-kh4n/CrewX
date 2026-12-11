import React from 'react';
import { event } from './event';
export const heroSlides = [
  { image:'/images/hero-crew-optimized.webp', mobileImage:'/images/hero-crew-optimized-mobile.webp', alt:'Event team in front of a concert stage', label:'EVENT WORKFORCE SOLUTIONS', title:<><span className="headline-line slide-reveal">Behind every great event,</span><span className="headline-line slide-reveal"><em>there is a great crew.</em></span></>, description:'The right people, ready to help your event run smoothly across Madhya Pradesh.', primary:['Hire our crew','https://wa.me/917225922802'], secondary:['Explore our services','#services'] },
  { image:event.artwork || '/images/hero-dj-optimized.webp', mobileImage:event.artwork ? null : '/images/hero-dj-optimized-mobile.webp', alt:'Concert artwork', label:"UPCOMING EVENT · NEW YEAR’S EVE 2026", title:<><span className="headline-line slide-reveal">Bhopal, get ready</span><span className="headline-line slide-reveal"><em>to go loud.</em></span></>, highlight:event.name.toUpperCase(), description:'A New Year’s Eve night of music, lights and energy.', details:`${event.dateLabel} · ${event.shortVenue}`, primary:['Explore event',`/events/${event.slug}`], secondary:['Crew updates','/join'], event:true },
];



