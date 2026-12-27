import { useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Trash2, X } from 'lucide-react';
import { displayDate, money, orderGst, orderSummary } from '../utils/ledger';
import { supabase } from '../lib/supabase';

export default function OrderDetails({ order, userId, loading, loadError, closeButton, onEdit, onEntry, onClose, onChanged }) {
  const summary = orderSummary(order);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const entries = [...(order.transactions || [])].sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.created_at.localeCompare(a.created_at));

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    closeButton.current.focus();
    return () => { element.close(); };
  }, [closeButton]);

  async function removeEntry(entry) {
    if (!window.confirm(`Delete "${entry.description}" (${money(entry.amount)})? This cannot be undone.`)) return;
    setDeleting(entry.id);
    setError('');
    try {
      const { error: deleteError } = await supabase.from('transactions').delete().eq('id', entry.id).eq('owner_id', userId).select('id').single();
      if (deleteError) throw deleteError;
      onChanged();
    } catch (err) {
      setError(`Could not delete entry: ${err.message}`);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <dialog ref={dialog} className="gi-dialog gi-order-dialog" aria-labelledby="order-detail-title"
      onCancel={event => { event.preventDefault(); if (!deleting) onClose(); }}
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (!deleting) onClose(); } }}>
      <div className="gi-order-detail">
      <div className="gi-detail-header"><div><p className="gi-eyebrow">ORDER DETAILS / {order.client}</p><h2 id="order-detail-title">{order.title}</h2></div><div className="gi-detail-actions"><button className="gi-button gi-button-outline" disabled={loading || Boolean(loadError) || Boolean(deleting)} onClick={onEdit}><Pencil size={15} aria-hidden="true" /> Edit order</button><button ref={closeButton} className="gi-icon-button" aria-label="Close order details" disabled={Boolean(deleting)} onClick={onClose}><X size={20} aria-hidden="true" /></button></div></div>
      <p className="gi-detail-meta">Ordered {displayDate(order.order_date)}{order.due_date && ` · Due ${displayDate(order.due_date)}`} · {order.status}</p>
      <p className="gi-detail-meta">Work location: {order.work_location || 'Not specified'}</p>
      <p className="gi-detail-meta">{order.gst_status === 'gst' ? `GST: 18% added (${money(orderGst(order))}); total including GST: ${money(Number(order.value) + orderGst(order))}` : order.gst_status === 'cash' ? 'Non-GST / cash order' : 'GST status unknown - review this order. Amount still to collect excludes unknown GST.'}</p>
      {order.notes && <p className="gi-order-notes">{order.notes}</p>}
      <dl className="gi-detail-totals"><div><dt>Order value</dt><dd>{money(order.value)}</dd></div><div><dt>Payments received</dt><dd className="gi-positive">{money(summary.received)}</dd></div><div><dt>Expenses</dt><dd>{money(summary.spent)}</dd></div><div><dt>Cash remaining</dt><dd>{money(summary.balance)}</dd></div><div><dt>{summary.overpaid ? 'Overpayment' : 'Still to collect'}</dt><dd>{money(summary.overpaid || summary.outstanding)}</dd></div></dl>
      <div className="gi-ledger-heading"><div><h3>Money in. Money out.</h3><p>Every payment and expense for this order.</p></div><div className="gi-detail-actions"><button className="gi-button gi-button-outline" disabled={loading || Boolean(loadError) || Boolean(deleting)} onClick={() => onEntry('expense')}><Plus size={16} aria-hidden="true" /> Add expense</button><button className="gi-button gi-button-dark" disabled={loading || Boolean(loadError) || Boolean(deleting)} onClick={() => onEntry('payment')}><Plus size={16} aria-hidden="true" /> Record payment</button></div></div>
      {loading && <p role="status">Refreshing order details…</p>}
      {loadError && <><p className="gi-error" role="alert">{loadError}</p><button className="gi-button gi-button-outline" onClick={onChanged}>Try again</button></>}
      {error && <p className="gi-error" role="alert">{error}</p>}
      {entries.length === 0 ? <p className="gi-ledger-empty">No entries yet. Record an advance, payment or expense to start tracking this job.</p>
        : <ul className="gi-entry-list">{entries.map(entry => <li key={entry.id}><span className={`gi-entry-icon ${entry.type}`} aria-hidden="true">{entry.type === 'payment' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}</span><div className="gi-entry-description"><strong>{entry.description}</strong><span>{displayDate(entry.entry_date)} · {entry.type === 'payment' ? 'Payment received' : entry.category}</span></div><strong className={entry.type === 'payment' ? 'gi-positive' : ''}>{entry.type === 'payment' ? '+' : '-'}{money(entry.amount)}</strong><button className="gi-icon-button gi-delete-button" aria-label={`Delete ${entry.description}`} disabled={loading || Boolean(loadError) || Boolean(deleting)} onClick={() => removeEntry(entry)}><Trash2 size={16} /></button></li>)}</ul>}
      <p className="gi-form-hint">Cash remaining = payments received minus recorded expenses. This is cash flow, not accounting profit.</p>
      </div>
    </dialog>
  );
}
