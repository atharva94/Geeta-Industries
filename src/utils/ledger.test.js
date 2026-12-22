import test from 'node:test';
import assert from 'node:assert/strict';
import { businessSummary, orderSummary } from './ledger.js';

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
  ]), { value: 300, received: 120, spent: 0, outstanding: 200 });
  assert.deepEqual(businessSummary([]), { value: 0, received: 0, spent: 0, outstanding: 0 });
});
