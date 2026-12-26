import fields from './fields.json';
import { defaultBlogPosts } from './blogPosts';

export const extraFields = [
  { id:'hero_image', section:'Hero', label:'Hero image', type:'image', defaultValue:'/images/hero-crew-optimized.webp' },
  { id:'hero_mobile', section:'Hero', label:'Mobile hero image', type:'image', defaultValue:'/images/hero-crew-optimized-mobile.webp' },
  { id:'hero_label', section:'Hero', label:'Small heading', type:'text', defaultValue:'EVENT WORKFORCE SOLUTIONS' },
  { id:'hero_title_1', section:'Hero', label:'Heading, first line', type:'text', defaultValue:'Behind every great event,' },
  { id:'hero_title_2', section:'Hero', label:'Heading, second line', type:'text', defaultValue:'there is a great crew.' },
  { id:'hero_description', section:'Hero', label:'Introduction', type:'text', defaultValue:'CrewX Workforce Solution provides event crew and volunteers in Bhopal, Indore and across Madhya Pradesh.' },
  { id:'hero_primary_label', section:'Hero', label:'First button', type:'text', defaultValue:'Hire our crew' },
  { id:'hero_primary_link', section:'Hero', label:'First button link', type:'link', defaultValue:'mailto:support.crewx@gmail.com' },
  { id:'hero_secondary_label', section:'Hero', label:'Second button', type:'text', defaultValue:'Explore our services' },
  { id:'hero_secondary_link', section:'Hero', label:'Second button link', type:'link', defaultValue:'#services' },
  { id:'volunteer_link', section:'Our crew and reach', label:'Volunteer community link', type:'link', defaultValue:'https://chat.whatsapp.com/L4ENxdWOzbLFXQAiraBTYp' },
  { id:'contact_email', section:'Contact', label:'Enquiry email for join form', type:'text', defaultValue:'support.crewx@gmail.com' },
  { id:'volunteers_count', section:'Our crew and reach', label:'Volunteer count', type:'number', defaultValue:'500' },
  { id:'districts_count', section:'Our crew and reach', label:'District count', type:'number', defaultValue:'12' },
  { id:'clients_count', section:'Our crew and reach', label:'Client count', type:'number', defaultValue:'56' },
  { id:'menu_open', section:'Navigation', label:'Open menu button', type:'text', defaultValue:'Menu' },
  { id:'menu_close', section:'Navigation', label:'Close menu button', type:'text', defaultValue:'Close' },
  { id:'event_experience_label', section:'Past events', label:'Event card label', type:'text', defaultValue:'TEAM EXPERIENCE' },
  { id:'upcoming_more_label', section:'Upcoming events', label:'Event link text', type:'text', defaultValue:'Find out more' },
  { id:'seo_home_title', section:'Search results', label:'Home page title', type:'text', defaultValue:'CrewX | Event Manpower & On-Ground Support in Bhopal & Indore' },
  { id:'seo_home_description', section:'Search results', label:'Home page description', type:'text', defaultValue:'CrewX Workforce Solutions & Events provides experienced event manpower, volunteers, production, hospitality and on-ground event support across Bhopal and Indore.' },
];
export const allFields = [...extraFields, ...fields];
export const defaultValues = Object.fromEntries(allFields.map(field => [field.id, field.defaultValue]));
export const defaultServices = [
  ['Crew & volunteers','We find and select crew members for your event. Before the event, we explain their roles, timings and where they need to be. On the day, we help guide the team and stay in touch with you from start to finish.'],
  ['Stage & production','Our crew helps set up, move equipment and work backstage.'],
  ['Food & drinks','We provide people for food counters, serving and guest support.'],
  ['Tickets & entry','Our team checks tickets, scans QR codes and helps guests enter.'],
  ['Guest & artist care','We welcome guests, look after artists and support VIP areas.'],
  ['Crowd support','Our crew helps people find their way and keeps queues moving.'],
  ['Event logistics','We help move supplies and keep the work on the ground going.'],
  ['Merchandise & help desk','We help run merchandise counters and answer visitor questions.'],
];
export const defaultPastEvents = [
  { name:'Diljit Dosanjh Live', location:'Indore', image:'/images/event-crew-optimized.webp', alt:'Event crew together at Diljit Dosanjh Live', description:'Our team helped manage food and drink staff, porters and event crew.' },
  { name:'Anuv Jain Live', location:'Indore', image:'/images/gallery-4-optimized.webp', alt:'Event team backstage at Anuv Jain Live', description:'Our team provided event crew to Buzz Events and helped coordinate staff on the ground.' },
  { name:'Adani Grahlaxmi Utsav', location:'Mumbai', image:'/images/adani-event-optimized.webp', alt:'The event team on stage at Adani Grahlaxmi Utsav', description:'Our team supplied event staff and helped with on-ground work at The Westin, Mumbai.' },
  { name:'Run for Tiger', location:'Van Bhavan, Bhopal', image:'/images/run-for-tiger-bhopal.jpg', alt:'Run for Tiger volunteers at Van Bhavan in Bhopal', description:'We provided volunteers to support the Run for Tiger event at Van Bhavan, Bhopal.' },
];
export const defaultContent = { values:defaultValues, services:defaultServices, pastEvents:defaultPastEvents, upcomingEvents:[], blogPosts:defaultBlogPosts };
export function mergeContent(data) {
  return {
    values:{ ...defaultValues, ...(data?.values && typeof data.values === 'object' ? data.values : {}) },
    services:Array.isArray(data?.services) ? data.services : defaultServices,
    pastEvents:Array.isArray(data?.pastEvents) ? data.pastEvents : defaultPastEvents,
    upcomingEvents:Array.isArray(data?.upcomingEvents) ? data.upcomingEvents : [],
    blogPosts:Array.isArray(data?.blogPosts) ? data.blogPosts : defaultBlogPosts,
  };
}
