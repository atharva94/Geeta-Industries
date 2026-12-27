function unique(values) {
  const found = [...new Set(values.filter(Boolean))];
  return found.length === 1 ? found[0] : '';
}

function parseDate(value) {
  const match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value);
  if (!match) return '';
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return '';
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

export function extractPurchaseOrder(text) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const references = [];
  const orderDates = [];
  const dueDates = [];
  const totals = [];
  const items = new Map();
  for (const line of lines) {
    const reference = line.match(/\b(?:p\.?\s*o\.?|purchase\s+order)\s*(?:no\.?|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]{2,})/i);
    if (reference) references.push(reference[1].toUpperCase());
    const due = line.match(/\b(?:due|delivery)\s+date\s*[:#-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{4})\b/i);
    if (due) dueDates.push(parseDate(due[1]));
    if (!/\b(?:due|delivery|invoice)\s+date\b/i.test(line)) {
      const date = line.match(/\b(?:order\s+date|p\.?\s*o\.?\s*date|date)\s*[:#-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{4})\b/i);
      if (date) orderDates.push(parseDate(date[1]));
    }
    const total = line.match(/\b(?:grand\s+total|total\s+amount|order\s+total)\s*(?:\(\s*(?:rs\.?|inr)\s*\))?\s*[:=]?\s*(?:rs\.?|inr|₹)?\s*(\d[\d,]*(?:\.\d{1,2})?)(?![\d.])/i);
    if (total) {
      const number = Number(total[1].replaceAll(',', ''));
      if (Number.isFinite(number) && number <= 999999999.99) totals.push(number.toFixed(2));
    }
    const item = line.match(/\|\s*([^|\n]{4,}?)\s+\*?\s*\d{1,2}[/-]\d{1,2}[/-]\d{4}\b/);
    if (item) {
      const description = item[1].replace(/\s+/g, ' ').trim();
      if (!items.has(description)) items.set(description, line.replace(/\s+/g, ' '));
    }
  }
  const reference = unique(references);
  const descriptions = [...items.keys()];
  const notes = [reference && `PO number: ${reference}`, descriptions.length && `Items:\n${[...items.values()].map(item => `- ${item}`).join('\n')}`].filter(Boolean).join('\n');
  return {
    title: descriptions.length === 1 ? descriptions[0].slice(0, 200) : reference ? `PO ${reference}` : '',
    order_date: unique(orderDates),
    due_date: unique(dueDates),
    value: unique(totals),
    notes: notes.length <= 4000 ? notes : ''
  };
}
