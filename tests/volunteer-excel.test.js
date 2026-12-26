import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strFromU8, unzipSync } from 'fflate';
import { createVolunteerWorkbook, fetchVolunteerResponses } from '../src/content/volunteerExcel.js';

const rows = [
  {id:'one',full_name:'=Test & person',email:'one@example.com',phone:'0987654321',review_status:'shortlisted',created_at:'2026-12-01T12:00:00Z',answers:{role:'Stage'},questions_snapshot:[{id:'role',label:'Preferred role'}]},
  {id:'two',full_name:'Second',email:'two@example.com',phone:'9876543210',review_status:'new',created_at:'2026-12-02T12:00:00Z',answers:{role:'Entry',city:'Bhopal'},questions_snapshot:[{id:'role',label:'Role now'},{id:'city',label:'City'}]},
];

test('Excel export preserves custom question versions and treats answers as text', () => {
  const files = unzipSync(createVolunteerWorkbook(rows));
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
  assert.match(sheet, /t="inlineStr"[^>]*><is><t xml:space="preserve">=Test &amp; person/);
  assert.match(sheet, /0987654321/);
  assert.match(sheet, /Question: Preferred role/);
  assert.match(sheet, /Question: Role now/);
  assert.match(sheet, />Stage</);
  assert.match(sheet, />Entry</);
  assert.ok(!files['xl/drawings/drawing1.xml']);
});

test('Excel export embeds each requested photo and rejects missing photos', () => {
  const files = unzipSync(createVolunteerWorkbook(rows, {one:'AQID',two:'BAUG'}));
  assert.deepEqual([...files['xl/media/image1.jpg']], [1,2,3]);
  assert.deepEqual([...files['xl/media/image2.jpg']], [4,5,6]);
  assert.match(strFromU8(files['xl/drawings/drawing1.xml']), /r:embed="rId2"/);
  assert.throws(() => createVolunteerWorkbook(rows, {one:'AQID'}), /photo is unavailable/i);
});

test('Excel export fetches every page of event responses', async () => {
  const records = Array.from({length:450}, (_,i) => ({id:String(i)}));
  const ranges = [];
  const client = {from(table) {
    assert.equal(table,'volunteer_submissions');
    const query = {
      select() {return this;}, eq(field,value) {assert.equal(field,'form_id'); assert.equal(value,'event-1'); return this;},
      order() {return this;}, range(start,end) {ranges.push([start,end]); this.start=start; this.end=end; return this;},
      async abortSignal() {return {data:records.slice(this.start,this.end+1),error:null};},
    };
    return query;
  }};
  assert.deepEqual(await fetchVolunteerResponses(client,'event-1',new AbortController().signal), records);
  assert.deepEqual(ranges,[[0,199],[200,399],[400,599]]);
});
