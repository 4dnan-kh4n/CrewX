import test from 'node:test';
import assert from 'node:assert/strict';
import { event, eventPhase, recruitmentIsOpen, openDepartment, recruitmentLabel } from '../src/data/event.js';

test('event changes at planned IST start and end without assuming completion', () => {
  assert.equal(Date.parse(event.start), Date.parse('2026-12-31T12:30:00Z'));
  assert.equal(eventPhase(event, Date.parse(event.start) - 1), 'upcoming');
  assert.equal(eventPhase(event, Date.parse(event.start)), 'in-progress');
  assert.equal(eventPhase(event, Date.parse(event.end)), 'awaiting-confirmation');
  assert.equal(eventPhase({ ...event, status:'completed' }, Date.parse(event.end)), 'completed');
});
test('cancelled and postponed events never open recruitment', () => {
  for (const status of ['cancelled', 'postponed', 'completed']) {
    const item = { ...event, status, recruitmentApproved:true, availableDepartments:[event.departments[0]] };
    assert.equal(eventPhase(item, 0), status);
    assert.equal(recruitmentIsOpen(item, 0), false);
  }
});
test('applications require approval, an open status, a valid department and a future event', () => {
  const item = { ...event, status:'recruitment-open', recruitmentApproved:true, availableDepartments:[event.departments[0]] };
  assert.equal(recruitmentIsOpen(item, Date.parse(event.start)-1), true);
  assert.equal(recruitmentIsOpen(item, Date.parse(event.start)), false);
  assert.equal(recruitmentIsOpen({ ...item, recruitmentApproved:false }, 0), false);
  assert.equal(recruitmentIsOpen({ ...item, availableDepartments:['Not a department'] }, 0), false);
  assert.equal(recruitmentIsOpen({ ...item, status:'recruitment-closed' }, 0), false);
  assert.equal(openDepartment(item, event.departments[0], 0), event.departments[0]);
  assert.equal(openDepartment(item, 'Not a department', 0), '');
  assert.equal(openDepartment(item, event.departments[0], Date.parse(event.start)), '');
  assert.equal(recruitmentLabel(event, 0), 'Recruitment not open yet');
  assert.equal(recruitmentLabel({ ...event, status:'recruitment-closed' }, 0), 'Recruitment closed');
  assert.equal(recruitmentLabel(item, Date.parse(event.start)), 'Recruitment closed');
});
