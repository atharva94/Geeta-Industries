import { orderSummary } from '../utils/ledger.js';

export function filterOrdersByMonth(orders, month) {
  return month ? orders.filter(order => order.order_date.startsWith(`${month}-`)) : orders;
}

export function filterExpensesByMonth(expenses, month) {
  return month ? expenses.filter(expense => expense.entry_date.startsWith(`${month}-`)) : expenses;
}

export function filterOrders(orders, filters) {
  const search = filters.search.trim().toLowerCase();
  const location = filters.location.trim().toLowerCase();
  return orders.filter(order => {
    if (filters.status !== 'All statuses' && order.status !== filters.status) return false;
    if (!`${order.title} ${order.client} ${order.notes} ${order.work_location}`.toLowerCase().includes(search)) return false;
    if (location && !(order.work_location || '').toLowerCase().includes(location)) return false;
    if (filters.dueFrom && (!order.due_date || order.due_date < filters.dueFrom)) return false;
    if (filters.dueTo && (!order.due_date || order.due_date > filters.dueTo)) return false;
    if (filters.minValue !== '' && Number(order.value) < Number(filters.minValue)) return false;
    if (filters.maxValue !== '' && Number(order.value) > Number(filters.maxValue)) return false;
    if (filters.payment !== 'all') {
      const { received, outstanding } = orderSummary(order);
      const paymentStatus = outstanding === 0 ? 'paid' : received === 0 ? 'unpaid' : 'partial';
      if (paymentStatus !== filters.payment) return false;
    }
    return true;
  });
}

async function readAll(client, userId, table) {
  const records = [];
  while (true) {
    const { data, count, error } = await client.from(table)
      .select('*', { count: 'exact' }).eq('owner_id', userId)
      .order('id').range(records.length, records.length + 499);
    if (error) throw error;
    if (typeof count !== 'number' || (data.length === 0 && records.length < count)) {
      throw new Error('Incomplete business records received. Please refresh before using the totals.');
    }
    records.push(...data);
    if (records.length >= count) return records;
  }
}

export async function fetchBusinessRecords(client, userId) {
  const [companies, orders, transactions, otherExpenses, monthlyItems, monthlyTargets, monthlyPayments] = await Promise.all([
    readAll(client, userId, 'companies'), readAll(client, userId, 'orders'), readAll(client, userId, 'transactions'),
    readAll(client, userId, 'business_expenses'), readAll(client, userId, 'monthly_expense_items'),
    readAll(client, userId, 'monthly_expense_targets'), readAll(client, userId, 'monthly_expense_payments')
  ]);
  const companyNames = new Map(companies.map(company => [company.id, company.name]));
  const byOrder = new Map(orders.map(order => [order.id, []]));
  for (const transaction of transactions) {
    const entries = byOrder.get(transaction.order_id);
    if (entries) entries.push(transaction);
  }
  return {
    companies: companies.sort((a, b) => a.name.localeCompare(b.name)),
    otherExpenses: otherExpenses.sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at)),
    monthlyItems: monthlyItems.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)),
    monthlyTargets, monthlyPayments,
    orders: orders.map(order => {
      const clientName = companyNames.get(order.company_id);
      if (!clientName) throw new Error('An order has no accessible company. Please check the business records.');
      return { ...order, client: clientName, transactions: byOrder.get(order.id) };
    }).sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
  };
}
