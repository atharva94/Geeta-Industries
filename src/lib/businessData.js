export async function fetchBusinessRecords(client, userId) {
  async function readAll(table) {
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

  const [orders, transactions] = await Promise.all([readAll('orders'), readAll('transactions')]);
  const byOrder = new Map(orders.map(order => [order.id, []]));
  for (const transaction of transactions) {
    const entries = byOrder.get(transaction.order_id);
    if (entries) entries.push(transaction);
  }
  return orders.map(order => ({ ...order, transactions: byOrder.get(order.id) }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
}
