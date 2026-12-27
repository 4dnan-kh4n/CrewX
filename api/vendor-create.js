import { createClient } from '@supabase/supabase-js';

// Dependencies are injectable so the authorization boundary can be tested without a live project.
export function makeVendorCreateHandler({ client = createClient, env = process.env } = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error:'Method not allowed.' }); }
    const url = env.VITE_SUPABASE_URL, publicKey = env.VITE_SUPABASE_PUBLISHABLE_KEY, secret = env.SUPABASE_SECRET_KEY;
    if (!url || !publicKey || !secret) return res.status(503).json({ error:'Vendor account creation needs a server setup in Vercel.' });
    const match = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '');
    if (!match) return res.status(401).json({ error:'Please sign in as an admin.' });
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const formId = typeof body.formId === 'string' ? body.formId : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 12 || password.length > 128 || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(formId) || body.sharingConfirmed !== true || body.emailConfirmed !== true) {
      return res.status(400).json({ error:'Enter a valid email, a password of 12–128 characters, and confirm sharing for this event.' });
    }
    try {
      const scoped = client(url, publicKey, { global:{ headers:{ Authorization:`Bearer ${match[1]}` } }, auth:{persistSession:false,autoRefreshToken:false} });
      const {data:identity,error:authError} = await scoped.auth.getUser(match[1]);
      if (authError || !identity?.user) return res.status(401).json({error:'Your sign-in expired. Please sign in again.'});
      const {data:allowed,error:permissionError} = await scoped.rpc('is_site_admin');
      if (permissionError || allowed !== true) return res.status(403).json({error:'Only a CrewX admin can create vendor accounts.'});
      const {data:privateReady,error:privacyError} = await scoped.rpc('vendor_privacy_ready');
      if (privacyError || privateReady !== true) return res.status(503).json({error:'Run the latest vendor access database setup to protect volunteer contact details first.'});
      const {data:form,error:formError} = await scoped.from('volunteer_forms').select('id').eq('id',formId).maybeSingle();
      if (formError || !form) return res.status(400).json({error:'Event not found. Save the event form first.'});
      // Check the access migration before creating a user, to avoid orphan accounts on setup errors.
      const {error:setupError} = await scoped.rpc('list_event_vendors',{p_form_id:formId});
      if (setupError) return res.status(503).json({error:'Run the vendor access database setup before creating accounts.'});
      const privileged = client(url, secret, {auth:{persistSession:false,autoRefreshToken:false}});
      const {data:created,error:createError} = await privileged.auth.admin.createUser({email,password,email_confirm:true});
      if (createError || !created?.user?.id) {
        if (createError?.code === 'email_exists' || createError?.code === 'user_already_exists') return res.status(409).json({error:'An account with this email already exists. Use Give event access instead.'});
        return res.status(400).json({error:'Could not create the vendor account. Check the email and password and try again.'});
      }
      try {
        const {error:grantError} = await scoped.rpc('manage_vendor_access',{p_form_id:formId,p_email:email,p_grant:true});
        if (grantError) throw grantError;
      } catch {
        return res.status(200).json({created:true,granted:false,message:'The account was created, but event access was not added. Use Give event access for this email.'});
      }
      return res.status(201).json({created:true,granted:true});
    } catch {
      return res.status(503).json({error:'Could not reach Supabase. Please try again.'});
    }
  };
}

export default makeVendorCreateHandler();
