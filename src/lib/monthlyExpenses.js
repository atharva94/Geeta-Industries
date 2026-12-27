export function monthlyChecklist(items, targets, payments, month) {
  const monthDate = `${month}-01`;
  return items.filter(item => item.start_month <= monthDate).map(item => {
    const target = targets.find(entry => entry.item_id === item.id && entry.month === monthDate);
    const entries = payments.filter(entry => entry.item_id === item.id && entry.month === monthDate);
    const targetPaise = Math.round(Number(target?.amount ?? item.default_amount) * 100);
    const paidPaise = entries.reduce((sum, entry) => sum + Math.round(Number(entry.amount) * 100), 0);
    return {
      ...item, target: targetPaise / 100, paid: paidPaise / 100,
      remaining: Math.max(0, targetPaise - paidPaise) / 100,
      overpaid: Math.max(0, paidPaise - targetPaise) / 100,
      status: paidPaise >= targetPaise ? 'Paid' : paidPaise > 0 ? 'Partially paid' : 'Unpaid',
      payments: entries.sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at))
    };
  });
}

export function businessChecklistPayments(items, payments, month) {
  const businessIds = new Set(items.filter(item => item.scope === 'business').map(item => item.id));
  return payments.filter(payment => businessIds.has(payment.item_id) && (!month || payment.entry_date.startsWith(`${month}-`)));
}
