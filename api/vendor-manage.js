import { createClient } from '@supabase/supabase-js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validEmail = email => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
export function makeVendorManageHandler({client=createClient,env=process.env}={}) {
  return async function handler(req,res) {
    res.setHeader('Cache-Control','no-store');
    if (req.method !== 'POST') {res.setHeader('Allow','POST');return res.status(405).json({error:'Method not allowed.'});}
    const url=env.VITE_SUPABASE_URL, key=env.VITE_SUPABASE_PUBLISHABLE_KEY, secret=env.SUPABASE_SECRET_KEY;
    if (!url || !key || !secret) return res.status(503).json({error:'Vendor account management needs server setup in Vercel.'});
    const match=/^Bearer\s+(\S+)$/i.exec(req.headers.authorization || '');
    if (!match) return res.status(401).json({error:'Please sign in as an admin.'});
    const body=req.body && typeof req.body==='object' && !Array.isArray(req.body) ? req.body : {};
    const action=body.action, email=typeof body.email==='string'?body.email.trim().toLowerCase():'', password=typeof body.password==='string'?body.password:'', id=typeof body.userId==='string'?body.userId:'';
    if (!['create','password','email'].includes(action) || ((action==='create' || action==='email') && (!validEmail(email) || body.emailConfirmed!==true)) || ((action==='create' || action==='password') && (password.length<12 || password.length>128)) || (action!=='create' && !uuid.test(id))) return res.status(400).json({error:'Check the vendor email, confirmation and password (12–128 characters).'});
    try {
      const scoped=client(url,key,{global:{headers:{Authorization:`Bearer ${match[1]}`}},auth:{persistSession:false,autoRefreshToken:false}});
      const {data:identity,error:authError}=await scoped.auth.getUser(match[1]);
      if (authError || !identity?.user) return res.status(401).json({error:'Your session expired. Please sign in again.'});
      const {data:admin,error:adminError}=await scoped.rpc('is_site_admin');
      if (adminError || admin!==true) return res.status(403).json({error:'Only a CrewX admin can manage vendor accounts.'});
      const {data:ready,error:readyError}=await scoped.rpc('vendor_privacy_ready');
      if (readyError || ready!==true) return res.status(503).json({error:'Run the latest vendor access database setup first.'});
      if (action!=='create') {
        const {data:vendor,error:vendorError}=await scoped.rpc('get_vendor_account',{p_user_id:id});
        if (vendorError || vendor!==true) return res.status(403).json({error:'This account is not a registered vendor.'});
      }
      const privileged=client(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
      if (action==='create') {
        const {data:created,error:err}=await privileged.auth.admin.createUser({email,password,email_confirm:true});
        if (err || !created?.user?.id) {
          if (err?.code==='email_exists' || err?.code==='user_already_exists') return res.status(409).json({error:'This email already has an account. Register it as an existing vendor instead.'});
          return res.status(400).json({error:'Could not create the vendor account. Check the email and password.'});
        }
        try {const {error:registerError}=await scoped.rpc('register_vendor_account',{p_email:email});if(registerError) throw registerError;}
        catch {return res.status(200).json({created:true,registered:false,message:'The login was created but not added to Vendor Management. Use Register existing vendor.'});}
        return res.status(201).json({created:true,registered:true});
      }
      const changes=action==='password'?{password}:{email,email_confirm:true};
      const {error:updateError}=await privileged.auth.admin.updateUserById(id,changes);
      if (updateError) return res.status(400).json({error:'Could not update this vendor account. Please check the details.'});
      return res.status(200).json({updated:true});
    } catch {return res.status(503).json({error:'Could not reach Supabase. Please try again.'});}
  };
}
export default makeVendorManageHandler();
