import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adminNavigationKey,formNavigationKey,vendorNavigationKey,readNavigation,writeNavigation,clearNavigation} from '../src/content/navigationMemory.js';

test('navigation state is isolated by user and can be cleared',()=>{
  const values=new Map();const storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
  const first=adminNavigationKey('user-one'),second=adminNavigationKey('user-two');
  writeNavigation(first,{section:'Vendor management'},storage);
  writeNavigation(formNavigationKey('user-one'),{formId:'event',tab:'responses',page:1},storage);
  assert.deepEqual(readNavigation(first,storage),{section:'Vendor management'});
  assert.deepEqual(readNavigation(second,storage),{});
  assert.deepEqual(readNavigation(vendorNavigationKey('user-one'),storage),{});
  clearNavigation(first,storage);assert.deepEqual(readNavigation(first,storage),{});
  storage.setItem(first,'invalid json');assert.deepEqual(readNavigation(first,storage),{});
  const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}};
  assert.deepEqual(readNavigation(first,blocked),{});assert.doesNotThrow(()=>writeNavigation(first,{},blocked));assert.doesNotThrow(()=>clearNavigation(first,blocked));
});
