import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPurchaseOrder } from './purchaseOrder.js';

test('extracts labelled fields and an item from a multi-page PO without duplicating them', () => {
  const page = 'PO No.: P12345 Example Customer\nDate: 25/12/2026\n123 | 456 | MACHINED SHAFT * 31/01/2027 EA 2.00 400.00\nTotal Amount (Rs): 800.00';
  assert.deepEqual(extractPurchaseOrder(`${page}\n${page}`), {
    title: 'MACHINED SHAFT', order_date: '2026-12-25', due_date: '', value: '800.00',
    notes: 'PO number: P12345\nItems:\n- 123 | 456 | MACHINED SHAFT * 31/01/2027 EA 2.00 400.00'
  });
});

test('leaves ambiguous or unreadable financial values and dates for manual entry', () => {
  const result = extractPurchaseOrder('PO No: A123\nDate: 31/02/2026\nTotal Amount (Rs) unreadable\nGrand Total: 100.00\nGrand Total: 200.00\nDelivery Date: 01/03/2027');
  assert.equal(result.title, 'PO A123');
  assert.equal(result.order_date, '');
  assert.equal(result.due_date, '2027-03-01');
  assert.equal(result.value, '');
});

test('keeps multiple item descriptions together in one order', () => {
  const result = extractPurchaseOrder('PO No: A123\n1 | 200 | SHAFT * 02/01/2027\n2 | 300 | ROLLER * 03/01/2027');
  assert.equal(result.title, 'PO A123');
  assert.equal(result.notes, 'PO number: A123\nItems:\n- 1 | 200 | SHAFT * 02/01/2027\n- 2 | 300 | ROLLER * 03/01/2027');
});
