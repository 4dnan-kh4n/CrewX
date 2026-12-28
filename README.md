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

## Event and crew updates

The events page currently has no listed opportunities. The crew enquiry form opens the visitor's email app; it does not automatically submit or save data. The Vercel configuration rewrites direct page URLs to the React app.
# Website admin setup

The editor needs a Supabase project. Until it is configured, the public site keeps using the content bundled with the website, and `/admin` shows a setup message. Edits are stored in Supabase and become public when **Publish changes** is selected.

1. Create a Supabase project at https://supabase.com/. In its SQL Editor, run the complete `supabase/setup.sql` file.
2. In **Authentication → Users**, create one email/password user for the site owner and confirm the email. Use an email address you control and set the password in the Supabase dashboard; never put it in source code or a `VITE_` variable. Copy the new user's UUID from the dashboard.
3. In the SQL Editor run the final commented `insert into private.site_admins` statement in `supabase/setup.sql`, replacing the example UUID with the new user's UUID. Disable public sign-ups in Supabase Authentication settings. Only UUIDs in that private table may change website content or upload images.
4. Copy `.env.example` to `.env.local`. Fill in the project URL and **publishable/anon** key from Supabase, and set `VITE_ADMIN_EMAIL` to the email used in step 2. Never use the secret/service-role key in a `VITE_` variable. The public admin username is `amin@crewx`; the configured email is used behind the scenes for Supabase authentication.
5. For Vercel, add the same three variables under the project’s environment variables and redeploy. Open `/admin`, sign in, edit the sections, then select **Publish changes**.

The editor supports website text, links, images, counts, and the service and event lists. Image uploads accept JPG, PNG and WebP up to 5 MB. Test the login, publishing, image upload and access policies in the configured Supabase project before relying on it. Change the initially shared password in Supabase before using the admin on a live site.

The admin and vendor pages keep the Supabase session across reloads and refresh access tokens while the session is valid. If the session ends or an expired token cannot be refreshed, the page returns to sign-in and clears private screen data. Signing out also updates other tabs in the same browser. This does not add a fixed inactivity or maximum session duration; those depend on Supabase Auth settings.

For password recovery, add `https://teamcrewx.vercel.app/admin/reset-password` to the Supabase project's Authentication → URL Configuration → Redirect URLs. The admin sign-in page can then request a recovery email. The address configured in `VITE_ADMIN_EMAIL` must be able to receive Supabase Auth emails: the default email service only sends to organization members; otherwise configure custom SMTP. The recipient sets their own password on the reset page. Do not share passwords, recovery links, or service-role keys.


## Event volunteer forms

Run the complete `supabase/volunteer-forms.sql` in the same Supabase project after `setup.sql`, then deploy the updated website. Sign in at `/admin` and choose **Volunteer forms**. Create a form for each event, add any extra questions, set it to **Open** and save it. Copy the form link and share it with volunteers. Closed forms no longer accept applications.

Every application requires a name, email, Indian mobile number, photo and consent. The database rejects another application to the same form with the same normalized email or mobile number. Different contact details cannot be recognized as the same person. Photos are resized to JPEG before upload and stored privately with the application. Admins can review and set a status, delete one response, delete all responses, or delete the whole form. Deleting a response also deletes its photo. Volunteer information is not stored in GitHub.

To export an event, open **Volunteer forms → event → Volunteer data**, optionally select **Include photos**, then choose **Export to Excel** and **Download Excel**. The workbook includes all pages, contact details, review status and custom answers. Photos are optional because they can make the file much larger. Downloads contain personal information and stay on the device after the original responses are deleted.

Before collecting real applications, test the entire flow using a test form: submit a test profile, verify that duplicates are blocked, check the admin card and photo, and delete the test data. Public submissions do not currently have CAPTCHA or dedicated rate limiting; monitor usage and add abuse protection before sharing links widely.

## Event vendor access

After `setup.sql` and `volunteer-forms.sql`, run the entire `supabase/vendor-access.sql` in the Supabase SQL Editor. Re-run it after `volunteer-forms.sql` if that script is applied again. This sets up event-specific database permissions; it does not grant any vendor access by itself.

To create vendor accounts from the website, add `SUPABASE_SECRET_KEY` as a server-only environment variable in the Vercel project, using the Supabase secret key (or legacy service_role key) from the same Supabase project. Never prefix it with `VITE_`, commit it, or place it in browser code. Redeploy after changing the variable. The server checks the caller's Supabase session and admin membership before using the key. The SQL setup above is also required.

In the CrewX admin, choose **Vendor management** to create a vendor account or register a previously created confirmed account. The email is the username. Admins can change it or set a new password; existing passwords cannot be displayed. No email is sent automatically: share the login and `/vendor` sign-in link securely. Vendors can change their own passwords after signing in.

To assign an event, open **Volunteer forms → event → Vendor access**, select one or more registered vendors and choose **Viewing only** or **Viewing and shortlisting**. Rights can be changed or removed individually. New grants default to viewing only. Existing grants retain shortlisting rights when upgrading, matching their earlier access; review them after the upgrade. Deleting an event removes its access entries.

Vendors can view assigned event profiles, questions and answers, with masked primary phone and email fields. Common phone numbers and email addresses in answers are redacted on the server, and answers to contact-labelled questions are hidden. Automatic redaction cannot reliably detect disguised contact details or text in photos; check the material before granting access. Only vendors with shortlisting rights can update the shared status. They cannot delete profiles, change forms or access other events. Removal blocks future requests but cannot erase information the vendor has already seen or saved. New application forms tell volunteers that event organisers or vendors may receive their details; check existing applicants' permissions before sharing older submissions.

Before granting access to real applications, use separate test accounts and two test events to verify that a vendor can review only the assigned event, cannot delete or edit applications, and loses access to profiles and photos after removal.

## Blog

The public article list is at `/blog`. To manage posts, sign in at `/admin` and select **Blog**. Add an article or open an existing one, then edit its title, page address, introduction, text, optional source and CrewX link. Leave a blank line between paragraphs; start a heading with `##` or a list item with `-`. Select **Show this article on the website** when it is ready, then select **Publish changes** at the top of the admin panel. Unchecked articles remain drafts. Changing an article's page address also changes its URL.

The production sitemap at `/sitemap.xml` is generated by the Vercel function in `api/sitemap.js` and includes published blog posts. It reads the same Supabase URL and publishable key used by the website; allow a few minutes for cached results to update. The local Vite development server does not run this Vercel function.
