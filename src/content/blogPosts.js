export const defaultBlogPosts = [
  {
    slug:'how-to-plan-event-crew', title:'How to plan the right crew for your event', category:'For event organisers',
    excerpt:'A simple guide to deciding which event roles you need, when people should arrive and how to keep everyone informed.',
    published:true, ctaLabel:'See how CrewX can support your event', ctaUrl:'/#services',
    referenceTitle:'Event planning guidance from the UK Health and Safety Executive', referenceUrl:'https://www.hse.gov.uk/event-safety/getting-started.htm',
    body:`A good event needs more than a venue and a stage. It needs people who know what to do, where to go and who to ask for help. A simple crew plan can make the day easier for everyone.

## Start with the event plan
Write down the date, venue, opening and closing times, and the expected number of guests. Include the time needed for setting up and packing away. A crew member who arrives only when the doors open may miss important work before the event.

Walk through the guest journey. Where will people enter? Where will they find food, seats, toilets and help? This helps you see where your team needs to be.

## List the jobs, not just the headcount
Make a list of work areas such as entry, ticket checks, guest help, food counters, backstage support and moving supplies. Write what each person will do and who will lead them. Some tasks need trained or authorised people, so check with the venue and event team before assigning them.

## Plan shifts and breaks
For each role, note the reporting time, shift length and break plan. Think about busy periods, such as when doors open or guests leave. Arrange enough cover so a break or late arrival does not leave an important point unattended.

## Share a clear briefing
Before the day, send the venue address, reporting point, dress code, contact person and a short role description. On site, introduce the team leader and show everyone where to get help. Make sure each person knows what to do if something does not seem safe.

## Keep a simple contact list
Give team leaders a way to reach each other. Agree on short updates and a backup contact if someone cannot be reached. Review the plan with the venue and the people responsible for safety; follow their instructions and local rules.

After the event, ask the team what worked and what could be clearer next time. Even a short review can improve the next plan.`,
  },
  {
    slug:'first-event-volunteer-shift', title:'Your first event volunteer shift: what to know', category:'For volunteers',
    excerpt:'From reporting time to asking for help, these simple tips can help you feel ready for your first event shift.',
    published:true, ctaLabel:'Find out how to join the CrewX community', ctaUrl:'/join',
    referenceTitle:'', referenceUrl:'',
    body:`Your first event shift can feel exciting and a little confusing. You do not need to know everything on day one. What matters is arriving prepared, listening to your team leader and asking when you are unsure.

## Before the event
Read the message from the organiser carefully. Check the event name, date, venue, reporting time and meeting point. Save the contact details of the person you should call if you are delayed or cannot find the team.

Ask about the dress code, shift length, breaks and any documents you need to carry. Plan how you will travel to and from the venue. If something in the message is unclear, ask before the event day.

## What to bring
Carry your phone with enough charge, any requested identification and a water bottle if the venue allows it. Wear comfortable shoes and the clothes your organiser asks for. Bring only what you need, and ask where your belongings can be kept.

## When you arrive
Report to the person or desk named in your instructions. Listen to the briefing and find out your role, work area, team leader and break time. Ask where to get drinking water and help if you need it.

Your role could involve welcoming guests, helping at a desk or supporting another team. Do the work you have been assigned. Do not enter restricted areas or handle equipment unless you are authorised and trained to do so.

## During the shift
Be polite and give clear information. If you do not know an answer, do not guess: ask your team leader. Tell them if you need a break, feel unwell or notice a problem. Follow the event and venue safety instructions.

At the end, check with your leader before leaving and return any pass or equipment you were given. Each shift is a chance to learn, meet people and build confidence.`,
  },
  {
    slug:'event-queue-management-basics', title:'Simple ways to make event entry easier for guests', category:'Event operations',
    excerpt:'Clear signs, a well-briefed team and a plan for common questions can help guests find the right way into an event.',
    published:true, ctaLabel:'Explore CrewX event support services', ctaUrl:'/#services',
    referenceTitle:'Crowd management controls from the UK Health and Safety Executive', referenceUrl:'https://www.hse.gov.uk/event-safety/crowd-management-controls.htm',
    body:`A guest’s experience often starts before they reach the main event. Clear directions and a prepared entry team can help people understand where to go and whom to ask.

## Think about the whole journey
Walk the route from the approach to the entrance. Check where guests will see the first sign, where they may need to wait and where tickets will be checked. Also think about how guests will move around the venue and leave at the end.

Ask the venue and the people responsible for safety to review the plan. They should decide the safe arrangements, capacity and emergency procedures for the event. Follow local rules and their instructions.

## Make information easy to find
Place clear signs where people need to make a choice, such as near entrances and separate ticket lines. Use simple words and make sure team members know where to direct guests who need assistance.

Brief the entry team on common questions: which gate to use, what guests need to show and whom to contact if a ticket cannot be checked. Give the team the same information so guests do not receive different answers.

## Keep the team connected
Choose a team leader for the entry area. Agree on how staff will report a growing queue, a blocked route or a guest who needs help. Staff should pass safety concerns to the people in charge rather than trying to manage a dangerous situation on their own.

## Plan for changes
Guests may arrive in groups, a gate may need to close, or bad weather may change the plan. Discuss possible changes with the venue in advance. Keep access and exit routes clear as directed by the responsible safety team.

After guests enter, ask the team what questions came up most often. Better signs or an earlier briefing may make the next event easier.`,
  },
];

export const validBlogSlug = slug => typeof slug === 'string' && slug.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
export function publicBlogPosts(posts) {
  return (Array.isArray(posts) ? posts : []).filter(post => post && post.published === true && validBlogSlug(post.slug) && typeof post.title === 'string' && post.title.trim() && typeof post.body === 'string' && post.body.trim());
}

export function validateBlogPosts(posts) {
  const slugs = new Set();
  for (const post of posts || []) {
    const slug = (post.slug || '').trim();
    if (slug && (slug !== post.slug || !validBlogSlug(slug) || slugs.has(slug))) return 'Each article needs a unique address using lowercase letters, numbers and hyphens.';
    if (slug) slugs.add(slug);
    if (post.published && (!slug || !post.title?.trim() || !post.excerpt?.trim() || !post.body?.trim())) return 'Published articles need a title, address, short introduction and article text.';
    if (post.ctaUrl && !/^\/(?!\/)/.test(post.ctaUrl)) return 'Article links must point to a page on the CrewX website, such as /join.';
    if (post.referenceUrl) {
      try { if (!['http:','https:'].includes(new URL(post.referenceUrl).protocol) || !post.referenceTitle?.trim()) return 'Add a source name and a valid http or https source URL.'; }
      catch {return 'Add a source name and a valid http or https source URL.';}
    }
    if (post.referenceTitle?.trim() && !post.referenceUrl?.trim()) return 'Add the URL for the source you named.';
  }
  return '';
}
