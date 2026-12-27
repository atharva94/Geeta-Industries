import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { monthlyChecklist, monthlyChecklistTotals, monthlyExtraPayments } from '../lib/monthlyExpenses';
import { displayDate, money, today } from '../utils/ledger';

export default function MonthlyExpenses({ items, targets, payments, userId, loading, error, companySelected, onChanged }) {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [message, setMessage] = useState('');
  const modal = useRef(null);
  const trigger = useRef(null);
  const rows = monthlyChecklist(items, targets, payments, month);
  const extras = monthlyExtraPayments(payments, month);
  const totals = monthlyChecklistTotals(rows, extras);

  useEffect(() => {
    if (!dialog) return undefined;
    const element = modal.current;
    const returnFocus = trigger.current;
    element.showModal();
    return () => { element.close(); returnFocus?.focus(); };
  }, [dialog]);

  function open(event, kind, item = null) {
    trigger.current = event.currentTarget;
    setFailure('');
    setMessage('');
    setDialog({ kind, item });
  }

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get('amount'));
    const name = dialog.kind === 'item' || dialog.kind === 'extra' ? String(form.get('name')).trim() : '';
    setFailure('');
    if (!Number.isFinite(amount) || amount < 0.01 || amount > 999999999.99 || Math.abs(amount * 100 - Math.round(amount * 100)) > 0.0001 || ((dialog.kind === 'item' || dialog.kind === 'extra') && !name)) {
      setFailure('Enter a valid description and amount with at most two decimal places.');
      return;
    }
    setBusy(true);
    try {
      let result;
      if (dialog.kind === 'item') {
        result = await supabase.from('monthly_expense_items').insert({
          owner_id: userId, name, scope: form.get('scope'), default_amount: amount, start_month: `${month}-01`
        }).select('id').single();
      } else if (dialog.kind === 'target') {
        result = await supabase.from('monthly_expense_targets').upsert({
          owner_id: userId, item_id: dialog.item.id, month: `${month}-01`, amount
        }, { onConflict: 'item_id,owner_id,month' }).select('id').single();
      } else if (dialog.kind === 'extra') {
        result = await supabase.from('monthly_expense_payments').insert({
          owner_id: userId, item_id: null, description: name, scope: form.get('scope'),
          month: `${month}-01`, amount, entry_date: form.get('entry_date')
        }).select('id').single();
      } else {
        result = await supabase.from('monthly_expense_payments').insert({
          owner_id: userId, item_id: dialog.item.id, month: `${month}-01`, amount, entry_date: form.get('entry_date')
        }).select('id').single();
      }
      if (result.error) throw result.error;
      setDialog(null);
      setMessage(dialog.kind === 'payment' || dialog.kind === 'extra' ? 'Payment recorded.' : 'Monthly expense saved.');
      onChanged();
    } catch (err) {
      setFailure(`Could not save: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function remove(payment) {
    if (!window.confirm(`Delete this payment of ${money(payment.amount)}? This cannot be undone.`)) return;
    setBusy(true);
    setFailure('');
    setMessage('');
    try {
      const { error: deleteError } = await supabase.from('monthly_expense_payments').delete().eq('id', payment.id).eq('owner_id', userId).select('id').single();
      if (deleteError) throw deleteError;
      setMessage('Payment deleted.');
      onChanged();
    } catch (err) {
      setFailure(`Could not delete payment: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(item) {
    if (!window.confirm(`Delete "${item.name}" and its monthly targets? This cannot be undone.`)) return;
    setBusy(true);
    setFailure('');
    setMessage('');
    try {
      const { error: deleteError } = await supabase.from('monthly_expense_items').delete().eq('id', item.id).eq('owner_id', userId).select('id').single();
      if (deleteError) throw deleteError;
      setMessage('Monthly item deleted.');
      onChanged();
    } catch (err) {
      setFailure(`Could not delete item: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="gi-order-register gi-expense-register" aria-labelledby="monthly-expenses-heading">
      <div className="gi-register-header"><div><h2 id="monthly-expenses-heading">Monthly checklist</h2><p>Track each target and every partial payment.</p></div><div className="gi-detail-actions"><button className="gi-button gi-button-outline" disabled={loading || Boolean(error) || busy} onClick={event => open(event, 'extra')}><Plus size={17} aria-hidden="true" /> Add extra payment</button><button className="gi-button gi-button-dark" disabled={loading || Boolean(error) || busy} onClick={event => open(event, 'item')}><Plus size={17} aria-hidden="true" /> Add monthly item</button></div></div>
      <div className="gi-business-expenses">
        <label className="gi-field gi-monthly-picker">Checklist month<input type="month" value={month} onChange={event => { if (event.target.value) setMonth(event.target.value); }} /></label>
        <p className="gi-form-hint">Targets repeat from their start month. Change a target for one month without changing other months. Business payments count in the shared cards by payment date{companySelected ? ' only when All companies is selected' : ''}; personal payments never count as business expenses. Do not record the same payment again under Other expenses.</p>
        {message && <p className="gi-save-notice" role="status">{message}</p>}
        {!dialog && failure && <p className="gi-error" role="alert">{failure}</p>}
        {error ? <><p className="gi-error" role="alert">{error}</p><button className="gi-button gi-button-outline" onClick={onChanged}>Try again</button></>
          : loading ? <p role="status">Loading your monthly checklist…</p>
          : rows.length === 0 && extras.length === 0 ? <p className="gi-ledger-empty">No monthly items or extra payments yet.</p>
          : <>
            <dl className="gi-monthly-summary"><div><dt>Monthly target</dt><dd>{money(totals.target)}</dd></div><div><dt>Paid (including extras)</dt><dd>{money(totals.paid)}</dd></div><div><dt>Still to pay on targets</dt><dd>{money(totals.remaining)}</dd></div></dl>
            <ul className="gi-monthly-list">{rows.map(item => <li key={item.id}>
              <div className="gi-monthly-item"><div><h3>{item.name}</h3><p>{item.scope === 'business' ? 'Business' : 'Personal'} · <strong>{item.status}</strong></p><p>Target {money(item.target)} · Paid {money(item.paid)} · {item.overpaid ? `Overpaid ${money(item.overpaid)}` : `Remaining ${money(item.remaining)}`}</p></div>
                <div className="gi-detail-actions"><button className="gi-button gi-button-outline" onClick={event => open(event, 'target', item)} disabled={busy}>Edit target</button><button className="gi-button gi-button-dark" onClick={event => open(event, 'payment', item)} disabled={busy}>Record payment</button>{!payments.some(payment => payment.item_id === item.id) && <button className="gi-icon-button gi-delete-button" aria-label={`Delete ${item.name}`} disabled={busy} onClick={() => removeItem(item)}><Trash2 size={16} /></button>}</div></div>
              {item.payments.length > 0 && <details className="gi-monthly-history"><summary>Payment history ({item.payments.length})</summary><ul className="gi-entry-list">{item.payments.map(payment => <li key={payment.id}><div className="gi-entry-description"><strong>{money(payment.amount)}</strong><span>Paid {displayDate(payment.entry_date)}</span></div><button className="gi-icon-button gi-delete-button" aria-label={`Delete ${item.name} payment of ${money(payment.amount)} on ${displayDate(payment.entry_date)}`} disabled={busy} onClick={() => remove(payment)}><Trash2 size={16} /></button></li>)}</ul></details>}
            </li>)}</ul>
            {extras.length > 0 && <section aria-labelledby="monthly-extras-heading"><h3 id="monthly-extras-heading">Extra payments</h3><ul className="gi-entry-list">{extras.map(payment => <li key={payment.id}><div className="gi-entry-description"><strong>{payment.description}</strong><span>Paid {displayDate(payment.entry_date)} · {payment.scope === 'business' ? 'Business' : 'Personal'}</span></div><strong>{money(payment.amount)}</strong><button className="gi-icon-button gi-delete-button" aria-label={`Delete ${payment.description} payment of ${money(payment.amount)}`} disabled={busy} onClick={() => remove(payment)}><Trash2 size={16} /></button></li>)}</ul></section>}
          </>}
      </div>
      {dialog && <dialog ref={modal} className="gi-dialog" aria-labelledby="monthly-expense-dialog-title" onCancel={event => { if (busy) event.preventDefault(); else setDialog(null); }}>
        <div className="gi-dialog-header"><div><p className="gi-eyebrow">MONTHLY CHECKLIST / {month}</p><h2 id="monthly-expense-dialog-title">{dialog.kind === 'item' ? 'Add monthly item' : dialog.kind === 'target' ? 'Edit monthly target' : dialog.kind === 'extra' ? 'Add extra payment' : 'Record payment'}</h2></div><button type="button" className="gi-icon-button" aria-label="Close dialog" disabled={busy} onClick={() => setDialog(null)}><X size={21} /></button></div>
        <form onSubmit={save}>
          {dialog.kind === 'item' || dialog.kind === 'extra' ? <><label className="gi-field">Description<input name="name" required maxLength={200} autoFocus placeholder={dialog.kind === 'extra' ? 'e.g. Equipment repair' : 'e.g. Workshop rent'} /></label><label className="gi-field">Type<select name="scope"><option value="business">Business</option><option value="personal">Personal / savings</option></select></label></> : <p className="gi-form-hint">{dialog.item.name} · {month}</p>}
          <label className="gi-field">{dialog.kind === 'payment' || dialog.kind === 'extra' ? 'Payment amount (INR)' : 'Monthly target (INR)'}<input name="amount" type="number" min="0.01" max="999999999.99" step="0.01" defaultValue={dialog.kind === 'target' ? dialog.item.target : ''} required /></label>
          {(dialog.kind === 'payment' || dialog.kind === 'extra') && <><label className="gi-field">Payment date<input name="entry_date" type="date" defaultValue={today()} required /></label><p className="gi-form-hint">This payment applies to the {month} checklist, even if paid in another month.{dialog.kind === 'extra' ? ' It does not change your fixed targets.' : ''}</p></>}
          {dialog.kind === 'item' && <p className="gi-form-hint">Repeats from {month}. Its target can be changed separately in any month.</p>}
          {failure && <p className="gi-error" role="alert">{failure}</p>}
          <div className="gi-dialog-actions"><button type="button" className="gi-button gi-button-outline" disabled={busy} onClick={() => setDialog(null)}>Cancel</button><button className="gi-button gi-button-dark" disabled={busy}>{busy ? 'Saving…' : dialog.kind === 'payment' || dialog.kind === 'extra' ? 'Save payment' : 'Save item'}</button></div>
        </form>
      </dialog>}
    </section>
  );
}
