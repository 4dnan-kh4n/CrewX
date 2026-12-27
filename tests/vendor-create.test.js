import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeVendorManageHandler} from '../api/vendor-manage.js';
const env={VITE_SUPABASE_URL:'https://example.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'public',SUPABASE_SECRET_KEY:'secret'};
const vendorId='00000000-0000-0000-0000-000000000002';
const body={action:'create',email:' Vendor@Example.com ',password:'long-secret-password',emailConfirmed:true};
function fixture(options={}){
  const calls=[];
  const client=(_url,key)=>{calls.push(['client',key]);if(key===env.SUPABASE_SECRET_KEY)return {auth:{admin:{createUser:async attrs=>{calls.push(['create',attrs]);return options.duplicate?{error:{code:'email_exists'}}:{data:{user:{id:vendorId}}};},updateUserById:async(id,attrs)=>{calls.push(['update',id,attrs]);return {data:{}};}}}};
    return {auth:{getUser:async()=>options.badToken?{error:{}}:{data:{user:{id:'admin'}}}},rpc:async(name,args)=>{calls.push(['rpc',name,args]);if(name==='is_site_admin')return {data:!options.notAdmin};if(name==='vendor_privacy_ready')return {data:!options.notReady};if(name==='get_vendor_account')return {data:!options.notVendor};if(name==='register_vendor_account'){if(options.registerFails)throw Error('offline');return {data:vendorId};}throw Error('unexpected');}};};
  let status,payload;const res={setHeader:()=>res,status:n=>{status=n;return res;},json:x=>{payload=x;return res;}};
  return {run:async(request={})=>{await makeVendorManageHandler({client,env})({method:'POST',headers:{authorization:'Bearer token'},body,...request},res);return {status,payload,calls};}};
}
test('account management requires a verified admin and registered target',async()=>{
  for(const config of [{badToken:true},{notAdmin:true},{notReady:true}]){const r=await fixture(config).run();assert.ok(r.status>=400);assert.equal(r.calls.some(c=>c[0]==='client' && c[1]==='secret'),false);}
  const denied=await fixture({notVendor:true}).run({body:{action:'password',userId:vendorId,password:'long-secret-password'}});assert.equal(denied.status,403);assert.equal(denied.calls.some(c=>c[0]==='update'),false);
  const result=await fixture().run();assert.equal(result.status,201);assert.equal(result.payload.registered,true);assert.equal(result.calls.find(c=>c[0]==='create')[1].email,'vendor@example.com');assert.equal(JSON.stringify(result.payload).includes(body.password),false);
  const change=await fixture().run({body:{action:'password',userId:vendorId,password:'another-long-password'}});assert.equal(change.status,200);assert.deepEqual(change.calls.find(c=>c[0]==='update').slice(1),[vendorId,{password:'another-long-password'}]);
  const email=await fixture().run({body:{action:'email',userId:vendorId,email:'new@example.com',emailConfirmed:true}});assert.deepEqual(email.calls.find(c=>c[0]==='update').slice(1),[vendorId,{email:'new@example.com',email_confirm:true}]);
});
test('invalid data, duplicates and registration failures are reported safely',async()=>{
  assert.equal((await fixture().run({method:'GET'})).status,405);assert.equal((await fixture().run({headers:{}})).status,401);
  assert.equal((await fixture().run({body:{...body,emailConfirmed:false}})).status,400);assert.equal((await fixture().run({body:{...body,password:'short'}})).status,400);
  assert.equal((await fixture({duplicate:true}).run()).status,409);const partial=await fixture({registerFails:true}).run();assert.equal(partial.payload.created,true);assert.equal(partial.payload.registered,false);
});
