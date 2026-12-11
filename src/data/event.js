export const event = {
  slug: 'nucleya-live-bhopal', name: 'Nucleya Live', dateLabel: '31 December 2026', shortDate: '31 DEC 2026', bannerDate: '31 DECEMBER',
  venue: 'Bittan Market Ground, Bhopal, Madhya Pradesh', shortVenue: 'Bittan Market Ground, Bhopal', organiser: 'Studio Euphoriaa', partner: 'Announcing soon',
  expectedFootfall: '2,500–3,000', expectedWorkforce: 'approximately 150', artwork: null, photo: '/images/nucleya-optimized.webp',
  artists: [{name:'Nucleya', role:'Headlining artist', image:'/images/nucleya-optimized.webp'}, {name:'Stuvi Krishna', role:'Supporting artist', image:'/images/stuvi-optimized.webp'}, {name:'Resident DJ', role:'Opening act · Bhopal', image:null}],
  start: '2026-12-31T18:00:00+05:30', end: '2027-01-01T02:00:00+05:30',
  status: 'upcoming', // upcoming, recruitment-open, recruitment-closed, completed, cancelled, postponed
  recruitmentApproved: false,
  departments: ['Food & Beverage', 'Production & Stage', 'Box Office & Ticketing', 'Guest Management & Hospitality', 'Crowd Management', 'Backstage Operations', 'Artist & Green Room Management', 'Logistics & Operations', 'Merchandise Management', 'Help Desk & Visitor Assistance'],
  operations: [
    ['Event manpower & volunteer management', 'Finding, briefing and coordinating the event team.'],
    ['Food & beverage operations', 'Supporting food counters, service areas and distribution.'],
    ['Production & stage support', 'Helping production teams with setup and stage work.'],
    ['Box office & ticketing', 'Helping with ticket checks, scanning and entry.'],
    ['Guest management & hospitality', 'Welcoming guests and supporting hospitality areas.'],
    ['Crowd management', 'Helping guests find their way and keeping queues moving.'],
    ['Backstage operations', 'Supporting the teams and work behind the stage.'],
    ['Artist & green room management', 'Helping artists and their teams backstage.'],
    ['Logistics & operations', 'Moving supplies and supporting on-ground work.'],
    ['Merchandise management', 'Supporting merchandise counters and stock handling.'],
    ['Help desk & visitor assistance', 'Answering visitor questions and offering directions.'],
  ],
  availableDepartments: [],
  schedule: [['6:00 PM', 'Gates open'], ['6:00–8:00 PM', 'Promotions, brand activations & light music'], ['8:00–9:30 PM', 'Resident DJ'], ['9:30–11:00 PM', 'Stuvi Krishna'], ['11:00–11:15 PM', 'Stage transition'], ['11:15 PM–1:00 AM', 'Nucleya Live'], ['1:00–2:00 AM', 'Afterparty & closing']],
};
export function eventPhase(event, now = Date.now()) {
  if (['cancelled', 'postponed', 'completed'].includes(event.status)) return event.status;
  if (now >= Date.parse(event.end)) return 'awaiting-confirmation';
  if (now >= Date.parse(event.start)) return 'in-progress';
  return 'upcoming';
}
export function recruitmentIsOpen(event, now = Date.now()) {
  return eventPhase(event, now) === 'upcoming' && event.status === 'recruitment-open' && event.recruitmentApproved && event.availableDepartments.some(d => event.departments.includes(d));
}
export function openDepartment(event, department, now = Date.now()) {
  return recruitmentIsOpen(event, now) && event.availableDepartments.includes(department) && event.departments.includes(department) ? department : '';
}
export function recruitmentLabel(event, now = Date.now()) {
  if (recruitmentIsOpen(event, now)) return 'Recruitment open';
  return event.status === 'recruitment-closed' || eventPhase(event, now) !== 'upcoming' ? 'Recruitment closed' : 'Recruitment not open yet';
}

