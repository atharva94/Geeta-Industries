import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareInquiry } from './inquiries.js';

const valid = { name: ' Workshop buyer ', company: ' Example Engineering ', phone: '+91 98765 43210', email: 'buyer@example.test', service: 'Precision machining', material: ' SS 304 ', quantity: '20 pieces', requirements: ' Machine a roller shaft to drawing. ' };

test('prepares only inquiry fields and trims details without requiring optional fields', () => {
  const { values, errors } = prepareInquiry({ ...valid, email: '', company: '', material: '', quantity: '', status: 'Closed', id: 'untrusted' });
  assert.deepEqual(errors, {});
  assert.equal(values.name, 'Workshop buyer');
  assert.equal(values.requirements, 'Machine a roller shaft to drawing.');
  assert.equal(values.email, '');
  assert.equal('status' in values, false);
  assert.equal('id' in values, false);
});

test('identifies whitespace-only requirements, invalid phone/email and unsupported services', () => {
  const { errors } = prepareInquiry({ ...valid, name: ' ', phone: '+91 12', email: 'not-an-email', service: 'Unknown', requirements: '\n  ' });
  assert.deepEqual(Object.keys(errors).sort(), ['email', 'name', 'phone', 'requirements', 'service']);
  assert.ok(prepareInquiry({ ...valid, phone: '1234567890123456' }).errors.phone);
  assert.ok(prepareInquiry({ ...valid, phone: 'call 9876543210' }).errors.phone);
});

test('accepts field limits and rejects oversized inquiry details', () => {
  assert.deepEqual(prepareInquiry({ ...valid, name: 'a'.repeat(120), requirements: 'a'.repeat(4000) }).errors, {});
  const { errors } = prepareInquiry({ ...valid, name: 'a'.repeat(121), company: 'a'.repeat(161), requirements: 'a'.repeat(4001) });
  assert.deepEqual(Object.keys(errors).sort(), ['company', 'name', 'requirements']);
});
