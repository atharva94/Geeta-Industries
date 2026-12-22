import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { today } from '../utils/ledger';

export default function LedgerDialog({ kind, order, userId, onClose, onSaved }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isOrder = kind === 'order';
  const editing = isOrder && Boolean(order);
  const title = isOrder ? editing ? 'Edit order' : 'Add a new order' : kind === 'payment' ? 'Record a payment' : 'Record an expense';

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    const titleValue = String(form.get(isOrder ? 'title' : 'description')).trim();
    const client = String(form.get('client') || '').trim();
    if (!titleValue || (isOrder && !client)) {
      setError('Please enter the required details, not just spaces.');
      return;
    }
    const amount = Number(form.get(isOrder ? 'value' : 'amount'));
    if (!Number.isFinite(amount) || amount < (isOrder ? 0 : 0.01) || amount > 999999999.99 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.0001) {
      setError('Enter a valid amount with at most two decimal places.');
      return;
    }
    setBusy(true);
    try {
      let result;
      if (isOrder) {
        const values = {
          title: titleValue, client, value: amount,
          order_date: form.get('order_date'),
          due_date: form.get('due_date') || null,
          status: form.get('status'),
          notes: String(form.get('notes')).trim()
        };
        result = editing
          ? await supabase.from('orders').update(values).eq('id', order.id).eq('owner_id', userId).select('id').single()
          : await supabase.from('orders').insert({ ...values, owner_id: userId }).select('id').single();
      } else {
        result = await supabase.from('transactions').insert({
          order_id: order.id, owner_id: userId, type: kind, amount,
          description: titleValue, entry_date: form.get('entry_date'),
          category: kind === 'payment' ? 'Customer payment' : form.get('category')
        }).select('id').single();
      }
      if (result.error) throw result.error;
      onSaved(isOrder ? result.data.id : order.id);
    } catch (err) {
      setError(`Could not save: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="gi-dialog" aria-labelledby="ledger-dialog-title" onCancel={event => { if (busy) event.preventDefault(); else onClose(); }}>
      <div className="gi-dialog-header"><div><p className="gi-eyebrow">{isOrder ? 'BUSINESS REGISTER' : order.title}</p><h2 id="ledger-dialog-title">{title}</h2></div><button className="gi-icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose}><X size={21} /></button></div>
      <form onSubmit={submit}>
        {isOrder ? <>
          <label className="gi-field">Order / job name<input name="title" defaultValue={order?.title || ''} placeholder="e.g. Stainless-steel helical screw" required maxLength={200} autoFocus /></label>
          <label className="gi-field">Client / business name<input name="client" defaultValue={order?.client || ''} placeholder="Who is this order for?" required maxLength={200} /></label>
          <div className="gi-form-grid"><label className="gi-field">Order value (INR)<input name="value" type="number" min="0" max="999999999.99" step="0.01" defaultValue={order?.value ?? ''} required /></label><label className="gi-field">Status<select name="status" defaultValue={order?.status || 'New'}>{['New', 'In progress', 'Completed', 'Cancelled'].map(status => <option key={status}>{status}</option>)}</select></label></div>
          <div className="gi-form-grid"><label className="gi-field">Order date<input name="order_date" type="date" defaultValue={order?.order_date || today()} required /></label><label className="gi-field">Due date (optional)<input name="due_date" type="date" defaultValue={order?.due_date || ''} /></label></div>
          <label className="gi-field">Job details / notes (optional)<textarea name="notes" rows={3} maxLength={4000} defaultValue={order?.notes || ''} placeholder="Material, dimensions, quantities or special instructions" /></label>
        </> : <>
          <label className="gi-field">{kind === 'payment' ? 'Payment description' : 'What was the money spent on?'}<input name="description" placeholder={kind === 'payment' ? 'e.g. Advance received by bank transfer' : 'e.g. SS material purchased for this job'} required maxLength={300} autoFocus /></label>
          <div className="gi-form-grid"><label className="gi-field">Amount (INR)<input name="amount" type="number" min="0.01" max="999999999.99" step="0.01" required /></label><label className="gi-field">Date<input name="entry_date" type="date" defaultValue={today()} required /></label></div>
          {kind === 'expense' && <label className="gi-field">Expense category<select name="category">{['Material', 'Labour', 'Machining', 'Transport', 'Welding', 'Utilities', 'Other'].map(category => <option key={category}>{category}</option>)}</select></label>}
          <p className="gi-form-hint">This entry will be linked to {order.client}’s order: {order.title}.</p>
        </>}
        {error && <p className="gi-error" role="alert">{error}</p>}
        <div className="gi-dialog-actions"><button type="button" className="gi-button gi-button-outline" disabled={busy} onClick={onClose}>Cancel</button><button className="gi-button gi-button-dark" disabled={busy}>{busy ? 'Saving…' : isOrder ? 'Save order' : 'Save entry'}</button></div>
      </form>
    </dialog>
  );
}
