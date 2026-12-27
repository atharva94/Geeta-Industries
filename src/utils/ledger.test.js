import test from 'node:test';
import assert from 'node:assert/strict';
import { businessSummary, orderGst, orderSummary } from './ledger.js';

test('tracks split payments and categorised spending without rounding drift', () => {
  const result = orderSummary({
    value: '1000.30',
    transactions: [
      { type: 'payment', amount: '600.10' },
      { type: 'payment', amount: '200.20' },
      { type: 'expense', amount: '300.10' },
      { type: 'expense', amount: '100.20' }
    ]
  });
  assert.deepEqual(result, { received: 800.3, spent: 400.3, balance: 400, outstanding: 200, overpaid: 0 });
});

test('keeps negative cash flow and identifies overpayments', () => {
  assert.deepEqual(orderSummary({ value: 100, transactions: [{ type: 'payment', amount: 120 }, { type: 'expense', amount: 150 }] }),
    { received: 120, spent: 150, balance: -30, outstanding: 0, overpaid: 20 });
});

test('does not offset another order outstanding with an overpayment', () => {
  assert.deepEqual(businessSummary([
    { value: 100, transactions: [{ type: 'payment', amount: 120 }] },
    { value: 200, transactions: [] }
  ]), { value: 300, received: 120, spent: 0, outstanding: 200, gst: 0, otherSpent: 0, estimatedEarnings: 300 });
  assert.deepEqual(businessSummary([]), { value: 0, received: 0, spent: 0, outstanding: 0, gst: 0, otherSpent: 0, estimatedEarnings: 0 });
});

test('adds GST to the amount owed but not to earnings, and rounds each order to paise', () => {
  const gstOrder = { value: '100.03', gst_status: 'gst', transactions: [{ type: 'payment', amount: '100.03' }] };
  assert.equal(orderGst(gstOrder), 18.01);
  assert.equal(orderSummary(gstOrder).outstanding, 18.01);
  assert.equal(orderGst({ value: 100, gst_status: 'cash' }), 0);
  assert.equal(orderGst({ value: 100, gst_status: null }), 0);
  const result = businessSummary([gstOrder, { value: '10.05', gst_status: 'cash', transactions: [] }], [{ amount: '3.10' }]);
  assert.equal(result.gst, 18.01);
  assert.equal(result.spent, 3.10);
  assert.equal(result.otherSpent, 3.10);
  assert.equal(result.estimatedEarnings, 106.98);
});

test('estimates earnings from order values and expenses, independently of payments', () => {
  const result = businessSummary([
    { value: '304000.10', transactions: [{ type: 'payment', amount: '1000.20' }, { type: 'expense', amount: '90100.05' }] },
    { value: '0.20', transactions: [{ type: 'expense', amount: '0.10' }] }
  ]);
  assert.equal(result.estimatedEarnings, 213900.15);
  assert.equal(businessSummary([{ value: '10.05', transactions: [{ type: 'expense', amount: '20.10' }] }]).estimatedEarnings, -10.05);
});
