import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchBusinessRecords, filterExpensesByMonth, filterOrders, filterOrdersByMonth } from './businessData.js';
import { businessSummary } from '../utils/ledger.js';
import { businessChecklistPayments, monthlyChecklist, monthlyChecklistTotals, monthlyExtraPayments } from './monthlyExpenses.js';

function fakeClient(tables, calls, cap = 500) {
  return {
    from(table) {
      return {
        select() { return this; },
        eq(field, value) { calls.push({ table, field, value }); return this; },
        order() { return this; },
        async range(start, end) {
          const records = ['business_expenses', 'monthly_expense_items', 'monthly_expense_targets', 'monthly_expense_payments'].includes(table) ? tables[table] || [] : tables[table];
          return { data: records.slice(start, Math.min(end + 1, start + cap)), count: records.length, error: null };
        }
      };
    }
  };
}

test('loads beyond the default 1000-record limit and associates every payment with its order', async () => {
  const companies = [{ id: 'company', name: 'Customer' }];
  const orders = Array.from({ length: 1001 }, (_, index) => ({ id: String(index), company_id: 'company', created_at: '2026-01-01T00:00:00Z' }));
  const transactions = Array.from({ length: 1002 }, (_, index) => ({ id: String(index), order_id: String(index % 1001) }));
  const calls = [];
  const result = await fetchBusinessRecords(fakeClient({ companies, orders, transactions }, calls), 'owner-id');
  assert.equal(result.orders.length, 1001);
  assert.equal(result.orders.reduce((sum, order) => sum + order.transactions.length, 0), 1002);
  assert.equal(result.orders.find(order => order.id === '0').transactions.length, 2);
  assert.equal(result.orders[0].client, 'Customer');
  assert.ok(calls.every(call => call.field === 'owner_id' && call.value === 'owner-id'));
});

test('respects a lower server row cap without skipping records', async () => {
  const orders = Array.from({ length: 12 }, (_, index) => ({ id: String(index), company_id: 'company', created_at: '2026-01-01T00:00:00Z' }));
  const result = await fetchBusinessRecords(fakeClient({ companies: [{ id: 'company', name: 'Customer' }], orders, transactions: [] }, [], 5), 'owner-id');
  assert.equal(result.orders.length, 12);
});

test('rejects orders whose company is unavailable rather than showing the wrong company', async () => {
  const orders = [{ id: 'order', company_id: 'missing', created_at: '2026-01-01T00:00:00Z' }];
  await assert.rejects(fetchBusinessRecords(fakeClient({ companies: [], orders, transactions: [] }, []), 'owner-id'), /no accessible company/);
});

test('keeps company records separate and displays the current company name on its orders', async () => {
  const companies = [{ id: 'a', name: 'Renamed' }, { id: 'b', name: 'Another' }];
  const orders = [{ id: '1', company_id: 'a', client: 'Old name', created_at: '2026-01-01T00:00:00Z' }, { id: '2', company_id: 'b', client: 'Another', created_at: '2026-01-01T00:00:00Z' }];
  const result = await fetchBusinessRecords(fakeClient({ companies, orders, transactions: [] }, []), 'owner-id');
  assert.equal(result.orders.find(order => order.id === '1').client, 'Renamed');
  assert.equal(result.orders.filter(order => order.company_id === 'a').length, 1);
  assert.deepEqual(result.companies.map(company => company.name), ['Another', 'Renamed']);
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

const filters = { search: '', status: 'All statuses', location: '', payment: 'all', dueFrom: '', dueTo: '', minValue: '', maxValue: '' };
const jobs = [
  { id: 'a', title: 'Shaft', client: 'Acme', notes: '', work_location: 'Pune workshop', status: 'New', value: '100.00', order_date: '2026-01-31', due_date: '2026-02-10', transactions: [{ type: 'payment', amount: '20.00', entry_date: '2026-03-01' }] },
  { id: 'b', title: 'Roller', client: 'Acme', notes: '', work_location: 'Site', status: 'In progress', value: '200.00', order_date: '2026-02-01', due_date: null, transactions: [] },
  { id: 'c', title: 'Screw', client: 'Other', notes: '', work_location: 'Pune workshop', status: 'Completed', value: '300.00', order_date: '2025-01-01', due_date: '2026-02-20', transactions: [{ type: 'payment', amount: '350.00' }] },
  { id: 'd', title: 'Sample', client: 'Other', notes: '', work_location: '', status: 'New', value: '0.00', order_date: '2026-01-01', due_date: '2026-02-15', transactions: [] }
];

test('filters by order month and includes later transactions in monthly totals', () => {
  assert.equal(filterOrdersByMonth(jobs, '').length, 4);
  const january = filterOrdersByMonth(jobs, '2026-01');
  assert.deepEqual(january.map(order => order.id), ['a', 'd']);
  assert.equal(businessSummary(january).received, 20);
  assert.deepEqual(filterOrdersByMonth(jobs, '2026-03'), []);
});

test('combines location, payment, due date and value filters', () => {
  assert.deepEqual(filterOrders(jobs, { ...filters, location: 'PUNE', payment: 'partial', dueFrom: '2026-02-10', dueTo: '2026-02-10', minValue: '100', maxValue: '100' }).map(order => order.id), ['a']);
  assert.deepEqual(filterOrders(jobs, { ...filters, payment: 'unpaid' }).map(order => order.id), ['b']);
  assert.deepEqual(filterOrders(jobs, { ...filters, payment: 'paid' }).map(order => order.id), ['c', 'd']);
  assert.deepEqual(filterOrders(jobs, { ...filters, dueFrom: '2026-02-11', dueTo: '2026-02-20' }).map(order => order.id), ['c', 'd']);
  assert.deepEqual(filterOrders(jobs, { ...filters, search: 'ACME', status: 'New' }).map(order => order.id), ['a']);
});

test('loads general expenses and filters them by their own date, not the order month', async () => {
  const business_expenses = [
    { id: 'a', amount: '50.10', entry_date: '2026-02-01', created_at: '2026-02-01T00:00:00Z' },
    { id: 'b', amount: '20.00', entry_date: '2026-01-31', created_at: '2026-01-31T00:00:00Z' }
  ];
  const result = await fetchBusinessRecords(fakeClient({ companies: [], orders: [], transactions: [], business_expenses }, []), 'owner-id');
  assert.equal(result.otherExpenses.length, 2);
  const januaryExpenses = filterExpensesByMonth(result.otherExpenses, '2026-01');
  assert.deepEqual(januaryExpenses.map(expense => expense.id), ['b']);
  assert.equal(businessSummary(filterOrdersByMonth(jobs, '2026-01'), januaryExpenses).estimatedEarnings, 80);
  assert.equal(businessSummary(filterOrdersByMonth(jobs, '2026-01'), []).estimatedEarnings, 100);
});

test('tracks partial and excess payments against a monthly target without changing other months', () => {
  const items = [{ id: 'a', scope: 'business', default_amount: '100.00', start_month: '2026-01-01' }];
  const targets = [{ item_id: 'a', month: '2026-02-01', amount: '150.00' }];
  const payments = [
    { item_id: 'a', month: '2026-02-01', amount: '40.10', entry_date: '2026-02-28', created_at: '2026-02-28T00:00:00Z' },
    { item_id: 'a', month: '2026-02-01', amount: '120.00', entry_date: '2026-03-01', created_at: '2026-03-01T00:00:00Z' }
  ];
  assert.equal(monthlyChecklist(items, targets, payments.slice(0, 1), '2026-02')[0].status, 'Partially paid');
  const feb = monthlyChecklist(items, targets, payments, '2026-02')[0];
  assert.equal(feb.target, 150);
  assert.equal(feb.paid, 160.10);
  assert.equal(feb.overpaid, 10.10);
  assert.equal(feb.status, 'Paid');
  const march = monthlyChecklist(items, targets, payments, '2026-03')[0];
  assert.equal(march.target, 100);
  assert.equal(march.status, 'Unpaid');
  assert.equal(monthlyChecklist(items, targets, payments, '2025-12').length, 0);
});

test('includes only business payments in financial totals using the payment date', () => {
  const items = [{ id: 'business', scope: 'business' }, { id: 'personal', scope: 'personal' }];
  const payments = [
    { item_id: 'business', month: '2026-01-01', entry_date: '2026-02-01', amount: '20.00' },
    { item_id: 'personal', month: '2026-02-01', entry_date: '2026-02-02', amount: '80.00' }
  ];
  assert.equal(businessChecklistPayments(items, payments, '2026-01').length, 0);
  assert.equal(businessSummary([], businessChecklistPayments(items, payments, '2026-02')).estimatedEarnings, -20);
  assert.equal(businessChecklistPayments(items, payments, '').length, 1);
});

test('extra payments increase paid without changing fixed targets or remaining amounts', () => {
  const items = [{ id: 'rent', scope: 'business', default_amount: '100.00', start_month: '2026-01-01' }];
  const payments = [
    { item_id: 'rent', month: '2026-01-01', entry_date: '2026-01-30', created_at: '2026-01-30T00:00:00Z', amount: '25.10' },
    { item_id: null, scope: 'business', description: 'Repair', month: '2026-01-01', entry_date: '2026-02-01', created_at: '2026-02-01T00:00:00Z', amount: '12.30' },
    { item_id: null, scope: 'personal', description: 'Personal', month: '2026-01-01', entry_date: '2026-01-30', created_at: '2026-01-30T00:00:00Z', amount: '7.20' },
    { item_id: null, scope: 'business', description: 'Next month', month: '2026-02-01', entry_date: '2026-02-01', created_at: '2026-02-01T00:00:00Z', amount: '3.00' }
  ];
  const rows = monthlyChecklist(items, [], payments, '2026-01');
  const extras = monthlyExtraPayments(payments, '2026-01');
  assert.deepEqual(monthlyChecklistTotals(rows, extras), { target: 100, paid: 44.6, remaining: 74.9 });
  assert.deepEqual(extras.map(payment => payment.description), ['Repair', 'Personal']);
  assert.equal(businessSummary([], businessChecklistPayments(items, payments, '2026-01')).spent, 25.1);
  assert.equal(businessSummary([], businessChecklistPayments(items, payments, '2026-02')).spent, 15.3);
  assert.equal(businessChecklistPayments(items, payments, '').length, 3);
  assert.deepEqual(monthlyChecklistTotals([], extras), { target: 0, paid: 19.5, remaining: 0 });
});
