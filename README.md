# CrewX website

CrewX Workforce Solution is a Bhopal-based event workforce and manpower management business serving Bhopal, Indore and the wider Madhya Pradesh region. This workspace is the starting point for its React website.

## Working in phases

1. **Foundation and direction:** preserve the brief and real imagery, agree on the visual direction and scope the first screen.
2. **React foundation and homepage:** establish the project and build a responsive, accessible homepage with the approved direction.
3. **Business pages:** develop the company, services, experience and contact content. Clearly distinguish personal and team experience from CrewX contracts.
4. **Crew and client journeys:** build the recruitment and enquiry interfaces, with honest submission states and eventual backend integration.
5. **Opportunities and administration:** introduce real listings and secure management capabilities when their requirements and infrastructure are ready.
6. **Cinematic polish and launch:** progressively add appropriate motion and event-specific interactions, test performance and accessibility, and prepare deployment.

These phases are a starting proposal; scope and ordering can change as the project develops. The current site includes the homepage, event and crew enquiry pages, and scroll-led animation. Enquiry forms use the visitor's email app; there is no backend or admin dashboard.

## Run locally

Install dependencies with `npm install`, then run `npm run dev` and open the local URL shown in the terminal. Run `npm run build` to create a production build.

## Reference material

- [Immersive website brief](reference/immersive-website-brief.md) — the supplied creative and technical reference. The request to work in phases takes precedence over its complete-build instructions.
- [Supplied images](reference/images/) — the logo and three event photographs. Confirm the event and the nature of CrewX's involvement before captioning portfolio images.

The intended palette is black, charcoal, orange and white. Contact details, event claims, image captions, forms, and any future integrations should be checked before publication. Do not invent testimonials, statistics, opportunities, partnerships or successful submissions.

The homepage uses GSAP ScrollTrigger for scroll-led photo scenes and section movement. Reduced-motion preferences turn off these effects. The event photographs are real reference assets; a 3D venue or cinematic fly-through has not yet been created.

## Event configuration

Edit `src/data/event.js` to update Nucleya's dates, schedule, status and available departments. Times include the `+05:30` offset. The event switches to an in-progress state at the planned start and awaits manual completion after its planned end. Set the status to `completed`, `cancelled` or `postponed` when confirmed.

Recruitment is closed by default. After approval, set `status` to `recruitment-open`, set `recruitmentApproved` to `true`, and list approved department names in `availableDepartments`. The crew and sponsorship forms prepare an email in the visitor's mail app; there is no backend or automatic submission. The event hero uses labelled AI-generated concept artwork. A user-supplied Nucleya photo is included; official event artwork and the remaining artist photos are still needed.

Run `npm test` for event timing and recruitment rules. The Vercel configuration rewrites direct event URLs to the React app.
