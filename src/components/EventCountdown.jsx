import React from 'react';
import { useCountdown } from '../hooks/useCountdown';
const labels = { 'in-progress': 'Event in progress', 'awaiting-confirmation': 'Event ended · completion awaiting confirmation', completed: 'Completed', cancelled: 'Cancelled', postponed: 'Postponed' };
export function EventCountdown({ event }) {
  const clock = useCountdown(event);
  if (clock.phase !== 'upcoming') return <p className="event-status">{labels[clock.phase]}</p>;
  return <div className="countdown" aria-live="off" aria-label={`Time until gates open: ${clock.days} days, ${clock.hours} hours, ${clock.minutes} minutes`}>
    {[['Days', clock.days], ['Hours', clock.hours], ['Minutes', clock.minutes], ['Seconds', clock.seconds]].map(([label, value]) => <div key={label}><strong>{String(value).padStart(2,'0')}</strong><span>{label}</span></div>)}
  </div>;
}
