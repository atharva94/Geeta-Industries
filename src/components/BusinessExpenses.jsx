import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { displayDate, money, today } from '../utils/ledger';

export default function BusinessExpenses({ expenses, userId, loading, error, companySelected, onChanged }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const dialog = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!dialogOpen) return undefined;
    const element = dialog.current;
    const returnFocus = trigger.current;
    element.showModal();
    return () => { element.close(); returnFocus?.focus(); };
  }, [dialogOpen]);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const description = String(form.get('description')).trim();
    const amount = Number(form.get('amount'));
    setFailure('');
    if (!description || !Number.isFinite(amount) || amount < 0.01 || amount > 999999999.99 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.0001) {
      setFailure('Enter a description and a valid amount with at most two decimal places.');
      return;
    }
    setBusy(true);
    try {
      const { error: saveError } = await supabase.from('business_expenses').insert({
        owner_id: userId, description, amount, category: form.get('category'), entry_date: form.get('entry_date')
      }).select('id').single();
      if (saveError) throw saveError;
      setDialogOpen(false);
      setMessage('Business expense saved.');
      onChanged();
    } catch (err) {
      setFailure(`Could not save expense: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function remove(expense) {
    if (!window.confirm(`Delete "${expense.description}" (${money(expense.amount)})? This cannot be undone.`)) return;
    setDeleting(expense.id);
    setFailure('');
    setMessage('');
    try {
      const { error: deleteError } = await supabase.from('business_expenses').delete().eq('id', expense.id).eq('owner_id', userId).select('id').single();
      if (deleteError) throw deleteError;
      setMessage('Business expense deleted.');
      onChanged();
    } catch (err) {
      setFailure(`Could not delete expense: ${err.message}`);
    } finally {
      setDeleting(null);
    }
  }

  return (
    <section className="gi-order-register gi-expense-register" aria-labelledby="business-expenses-heading">
      <div className="gi-register-header"><div><h2 id="business-expenses-heading">Other business expenses</h2><p>Costs not linked to a particular order.</p></div><button ref={trigger} className="gi-button gi-button-dark" disabled={loading || Boolean(error)} onClick={() => { setFailure(''); setMessage(''); setDialogOpen(true); }}><Plus size={17} aria-hidden="true" /> Add expense</button></div>
      <div className="gi-business-expenses">
        <p className="gi-form-hint">{companySelected ? 'These are general business expenses. They are excluded from company-specific totals.' : 'These expenses are included in business-wide spending and estimated earnings.'} The selected month uses the expense date.</p>
        {message && <p className="gi-save-notice" role="status">{message}</p>}
        {!dialogOpen && failure && <p className="gi-error" role="alert">{failure}</p>}
        {error ? <><p className="gi-error" role="alert">{error}</p><button className="gi-button gi-button-outline" onClick={onChanged}>Try again</button></> : loading ? <p role="status">Loading your business expenses…</p>
          : expenses.length === 0 ? <p className="gi-ledger-empty">No other expenses in this period.</p>
          : <ul className="gi-entry-list">{expenses.map(expense => <li key={expense.id}><span className="gi-entry-icon expense" aria-hidden="true"><ArrowUpRight size={20} /></span><div className="gi-entry-description"><strong>{expense.description}</strong><span>{displayDate(expense.entry_date)} · {expense.category}</span></div><strong>{money(expense.amount)}</strong><button className="gi-icon-button gi-delete-button" aria-label={`Delete ${expense.description}`} disabled={Boolean(deleting)} onClick={() => remove(expense)}><Trash2 size={16} /></button></li>)}</ul>}
      </div>
      {dialogOpen && <dialog ref={dialog} className="gi-dialog" aria-labelledby="business-expense-dialog-title" onCancel={event => { if (busy) event.preventDefault(); else setDialogOpen(false); }}>
        <div className="gi-dialog-header"><div><p className="gi-eyebrow">BUSINESS EXPENSES</p><h2 id="business-expense-dialog-title">Add expense</h2></div><button type="button" className="gi-icon-button" aria-label="Close dialog" disabled={busy} onClick={() => setDialogOpen(false)}><X size={21} /></button></div>
        <form onSubmit={save}>
          <label className="gi-field">Description<input name="description" placeholder="e.g. Workshop rent" required maxLength={300} autoFocus /></label>
          <div className="gi-form-grid"><label className="gi-field">Amount (INR)<input name="amount" type="number" min="0.01" max="999999999.99" step="0.01" required /></label><label className="gi-field">Date<input name="entry_date" type="date" defaultValue={today()} required /></label></div>
          <label className="gi-field">Category<select name="category">{['Rent', 'Utilities', 'Labour', 'Transport', 'Equipment', 'Other'].map(category => <option key={category}>{category}</option>)}</select></label>
          {failure && <p className="gi-error" role="alert">{failure}</p>}
          <div className="gi-dialog-actions"><button type="button" className="gi-button gi-button-outline" disabled={busy} onClick={() => setDialogOpen(false)}>Cancel</button><button className="gi-button gi-button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save expense'}</button></div>
        </form>
      </dialog>}
    </section>
  );
}
