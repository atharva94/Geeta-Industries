import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchBusinessRecords } from './businessData.js';

function fakeClient(tables, calls, cap = 500) {
  return {
    from(table) {
      return {
        select() { return this; },
        eq(field, value) { calls.push({ table, field, value }); return this; },
        order() { return this; },
        async range(start, end) {
          const records = tables[table];
          return { data: records.slice(start, Math.min(end + 1, start + cap)), count: records.length, error: null };
        }
      };
    }
  };
}

test('loads beyond the default 1000-record limit and associates every payment with its order', async () => {
  const orders = Array.from({ length: 1001 }, (_, index) => ({ id: String(index), created_at: '2026-01-01T00:00:00Z' }));
  const transactions = Array.from({ length: 1002 }, (_, index) => ({ id: String(index), order_id: String(index % 1001) }));
  const calls = [];
  const result = await fetchBusinessRecords(fakeClient({ orders, transactions }, calls), 'owner-id');
  assert.equal(result.length, 1001);
  assert.equal(result.reduce((sum, order) => sum + order.transactions.length, 0), 1002);
  assert.equal(result.find(order => order.id === '0').transactions.length, 2);
  assert.ok(calls.every(call => call.field === 'owner_id' && call.value === 'owner-id'));
});

test('respects a lower server row cap without skipping records', async () => {
  const orders = Array.from({ length: 12 }, (_, index) => ({ id: String(index), created_at: '2026-01-01T00:00:00Z' }));
  const result = await fetchBusinessRecords(fakeClient({ orders, transactions: [] }, [], 5), 'owner-id');
  assert.equal(result.length, 12);
});

test('rejects a partial response instead of showing incomplete financial totals', async () => {
  const client = {
    from() {
      return {
        select() { return this; },
        eq() { return this; },
        order() { return this; },
        async range() { return { data: [], count: 10, error: null }; }
      };
    }
  };
  await assert.rejects(fetchBusinessRecords(client, 'owner-id'), /Incomplete business records/);
});
