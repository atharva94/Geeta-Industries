export const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2
}).format(value);

export function orderGst(order) {
  const valuePaise = Math.round(Number(order.value) * 100);
  return order.gst_status === 'gst' ? Math.round(valuePaise * 18 / 100) / 100 : 0;
}

export function orderSummary(order) {
  let receivedPaise = 0;
  let spentPaise = 0;
  for (const entry of order.transactions || []) {
    const paise = Math.round(Number(entry.amount) * 100);
    if (entry.type === 'payment') receivedPaise += paise;
    else if (entry.type === 'expense') spentPaise += paise;
  }
  const valuePaise = Math.round(Number(order.value) * 100) + Math.round(orderGst(order) * 100);
  return {
    received: receivedPaise / 100,
    spent: spentPaise / 100,
    balance: (receivedPaise - spentPaise) / 100,
    outstanding: Math.max(0, valuePaise - receivedPaise) / 100,
    overpaid: Math.max(0, receivedPaise - valuePaise) / 100
  };
}

export function businessSummary(orders, otherExpenses = []) {
  const totals = { value: 0, received: 0, spent: 0, outstanding: 0, gst: 0, otherSpent: 0 };
  for (const order of orders) {
    const summary = orderSummary(order);
    totals.value += Math.round(Number(order.value) * 100);
    totals.gst += Math.round(orderGst(order) * 100);
    for (const key of ['received', 'spent', 'outstanding']) totals[key] += Math.round(summary[key] * 100);
  }
  for (const expense of otherExpenses) totals.otherSpent += Math.round(Number(expense.amount) * 100);
  totals.spent += totals.otherSpent;
  return {
    ...Object.fromEntries(Object.entries(totals).map(([key, value]) => [key, value / 100])),
    estimatedEarnings: (totals.value - totals.spent) / 100
  };
}

export function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export const displayDate = value => new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
