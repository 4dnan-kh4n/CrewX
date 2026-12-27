import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeVendorCreateHandler } from '../api/vendor-create.js';

const env={VITE_SUPABASE_URL:'https://example.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'public-key',SUPABASE_SECRET_KEY:'server-only-key'};
const body={email:' Vendor@Example.com ',password:'long-secret-password',formId:'00000000-0000-0000-0000-000000000100',sharingConfirmed:true,emailConfirmed:true};
function fixture(options={}) {
  const calls=[];
  const client=(_url,key) => {
    calls.push(['client',key]);
    if (key===env.SUPABASE_SECRET_KEY) return {auth:{admin:{createUser:async attrs=>{calls.push(['create',attrs]);return options.duplicate?{error:{code:'email_exists'}}:{data:{user:{id:'vendor-id'}}};}}}};
    return {
      auth:{getUser:async token=>{calls.push(['verify',token]);return options.badToken?{error:{}}:{data:{user:{id:'admin-id'}}};}},
      rpc:async (name,args)=>{calls.push(['rpc',name,args]); if(name==='is_site_admin') return {data:!options.notAdmin}; if(name==='vendor_privacy_ready') return {data:!options.privacyNotReady}; if(name==='list_event_vendors') return options.setupError?{error:{}}:{data:[]}; if(name==='manage_vendor_access') {if(options.grantThrows) throw new Error('offline');return options.grantError?{error:{}}:{data:null};} throw new Error('unexpected rpc');},
      from:name=>({select:()=>({eq:()=>({maybeSingle:async()=>{calls.push(['form',name]);return options.noForm?{data:null}:{data:{id:body.formId}};}})})}),
    };
  };
  let status, payload; const headers={};
  const res={setHeader:(k,v)=>{headers[k]=v;return res;},status:n=>{status=n;return res;},json:x=>{payload=x;return res;}};
  const run=async (request={})=>{await makeVendorCreateHandler({client,env})( {method:'POST',headers:{authorization:'Bearer valid-token'},body,...request},res);return {status,payload,headers,calls};};
  return {run,calls};
}

test('only a verified site admin can create an account and grant an existing event',async()=>{
  for(const config of [{badToken:true},{notAdmin:true},{privacyNotReady:true},{noForm:true},{setupError:true}]) {
    const result=await fixture(config).run();
    assert.ok(result.status>=400);assert.equal(result.calls.some(call=>call[0]==='create'),false);
    assert.equal(result.calls.some(call=>call[0]==='client' && call[1]===env.SUPABASE_SECRET_KEY),false);
  }
  const result=await fixture().run();
  assert.equal(result.status,201);assert.equal(result.payload.granted,true);
  assert.deepEqual(result.calls.find(call=>call[0]==='create')[1],{email:'vendor@example.com',password:body.password,email_confirm:true});
  assert.deepEqual(result.calls.find(call=>call[1]==='manage_vendor_access')[2],{p_form_id:body.formId,p_email:'vendor@example.com',p_grant:true});
  assert.equal(JSON.stringify(result.payload).includes(body.password),false);assert.equal(result.headers['Cache-Control'],'no-store');
});

test('invalid requests, duplicates and partial failures do not misrepresent access',async()=>{
  assert.equal((await fixture().run({method:'GET'})).status,405);
  assert.equal((await fixture().run({headers:{}})).status,401);
  assert.equal((await fixture().run({body:{...body,sharingConfirmed:false}})).status,400);
  assert.equal((await fixture().run({body:{...body,password:'short'}})).status,400);
  const duplicate=await fixture({duplicate:true}).run();assert.equal(duplicate.status,409);assert.equal(duplicate.calls.some(call=>call[1]==='manage_vendor_access'),false);
  for(const config of [{grantError:true},{grantThrows:true}]) {const result=await fixture(config).run();assert.equal(result.payload.created,true);assert.equal(result.payload.granted,false);}
});
