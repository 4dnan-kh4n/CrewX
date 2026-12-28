import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeAuthSession} from '../src/content/authSession.js';

function fixture() {
  let time=100000, listener, id=0, refresh={data:{session:null},error:null}, signedOut=0, unsubscribed=false;
  const timers=new Map(), states=[];
  const client={auth:{
    onAuthStateChange:cb=>{listener=cb;return {data:{subscription:{unsubscribe:()=>{unsubscribed=true;}}}};},
    getSession:()=>typeof refresh==='function'?refresh():Promise.resolve(refresh),
    signOut:async options=>{assert.equal(options.scope,'local');signedOut++;listener('SIGNED_OUT',null);return {error:null};},
  }};
  const stop=observeAuthSession(client,s=>states.push(s),{now:()=>time,setTimeout:fn=>{const key=++id;timers.set(key,fn);return key;},clearTimeout:key=>timers.delete(key)});
  return {states,emit:(event,session)=>listener(event,session),setNow:n=>{time=n;},setRefresh:value=>{refresh=value;},fire:()=>{const [key,fn]=timers.entries().next().value;timers.delete(key);return fn();},stop,get signedOut(){return signedOut;},get unsubscribed(){return unsubscribed;}};
}
const session=(id,expires_at)=>({user:{id},expires_at,access_token:`token-${id}`});

test('session state stays in sync and responds to sign-out in another tab',()=>{
  const f=fixture();f.emit('INITIAL_SESSION',session('admin',110));assert.equal(f.states.at(-1).session.user.id,'admin');
  f.emit('SIGNED_OUT',null);assert.equal(f.states.at(-1).session,null);assert.equal(f.states.at(-1).expired,true);
  f.stop();assert.equal(f.unsubscribed,true);
});

test('expired sessions renew when possible and otherwise sign out locally',async()=>{
  const f=fixture();f.emit('INITIAL_SESSION',session('vendor',101));f.setNow(101000);
  f.setRefresh({data:{session:session('vendor',200)},error:null});await f.fire();
  assert.equal(f.states.at(-1).session.expires_at,200);assert.equal(f.signedOut,0);
  f.setNow(200000);f.setRefresh({data:{session:null},error:new Error('expired')});await f.fire();
  assert.equal(f.states.at(-1).session,null);assert.equal(f.states.at(-1).checking,false);assert.equal(f.signedOut,1);f.stop();
});

test('a stale expiry check cannot sign out a newly signed-in user',async()=>{
  const f=fixture();f.emit('INITIAL_SESSION',session('old',101));f.setNow(101000);
  let resolve;f.setRefresh(()=>new Promise(r=>{resolve=r;}));const pending=f.fire();
  f.emit('SIGNED_IN',session('new',200));resolve({data:{session:null},error:new Error('expired')});await pending;
  assert.equal(f.states.at(-1).session.user.id,'new');assert.equal(f.signedOut,0);f.stop();
});
