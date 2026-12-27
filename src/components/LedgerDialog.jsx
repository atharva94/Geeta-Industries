import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { money, orderGst, today } from '../utils/ledger';
import { extractPurchaseOrder } from '../lib/purchaseOrder';

export default function LedgerDialog({ kind, order, companies, companyId, userId, onClose, onSaved }) {
  const dialog = useRef(null);
  const importController = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState('');
  const [importError, setImportError] = useState('');
  const [pdfText, setPdfText] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const [orderFields, setOrderFields] = useState({
    title: order?.title || '', company_id: order?.company_id || companyId || '', work_location: order?.work_location || '',
    value: order?.value ?? '', status: order?.status || 'New', order_date: order?.order_date || today(),
    due_date: order?.due_date || '', notes: order?.notes || '', gst_status: order?.gst_status || ''
  });
  const isOrder = kind === 'order';
  const editing = isOrder && Boolean(order);
  const title = isOrder ? editing ? 'Edit order' : 'Add a new order' : kind === 'payment' ? 'Record a payment' : 'Record an expense';

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { importController.current?.abort(); element.close(); };
  }, []);

  async function importPdf(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImporting(true);
    setImportError('');
    setPdfText('');
    setSuggestions(null);
    setImportProgress('Opening PDF...');
    const controller = new AbortController();
    importController.current = controller;
    try {
      const { readPurchaseOrderPdf } = await import('../lib/purchaseOrderPdf');
      const text = await readPurchaseOrderPdf(file, setImportProgress, controller.signal);
      setPdfText(text);
      setSuggestions(extractPurchaseOrder(text));
    } catch (err) {
      if (err.name === 'AbortError') setImportProgress('PDF import cancelled.');
      else setImportError(`Could not read the PDF: ${err.message || String(err)}`);
    } finally {
      setImporting(false);
      if (!controller.signal.aborted) setImportProgress('');
      if (importController.current === controller) importController.current = null;
    }
  }

  function applySuggestions() {
    const entries = Object.entries(suggestions).filter(([, value]) => value);
    if (entries.some(([field, value]) => orderFields[field] && String(orderFields[field]) !== value)
      && !window.confirm('Replace existing values with the suggested PDF details?')) return;
    setOrderFields(current => ({ ...current, ...Object.fromEntries(entries) }));
  }

  function changeOrderField(event) {
    setOrderFields(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    const titleValue = String(form.get(isOrder ? 'title' : 'description')).trim();
    const company = isOrder ? companies.find(item => item.id === form.get('company_id')) : null;
    if (!titleValue || (isOrder && !company)) {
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
          title: titleValue, client: company.name, company_id: company.id, value: amount,
          work_location: String(form.get('work_location')).trim(),
          order_date: form.get('order_date'),
          due_date: form.get('due_date') || null,
          status: form.get('status'), gst_status: form.get('gst_status') || null,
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
      onSaved(isOrder ? result.data.id : order.id, isOrder ? company.id : order.company_id);
    } catch (err) {
      setError(`Could not save: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="gi-dialog" aria-labelledby="ledger-dialog-title" onCancel={event => { if (busy || importing) event.preventDefault(); else onClose(); }}>
      <div className="gi-dialog-header"><div><p className="gi-eyebrow">{isOrder ? 'BUSINESS REGISTER' : order.title}</p><h2 id="ledger-dialog-title">{title}</h2></div><button className="gi-icon-button" aria-label="Close dialog" disabled={busy || importing} onClick={onClose}><X size={21} /></button></div>
      <form onSubmit={submit}>
        {isOrder ? <>
          {!editing && <div className="gi-po-import">
            <label className="gi-field">Import purchase order PDF<input type="file" accept=".pdf,application/pdf" disabled={busy || importing} onChange={importPdf} /></label>
            <p className="gi-form-hint">Read locally, including scans. The PDF is not saved. Review every suggestion before saving.</p>
            {importProgress && <p className="gi-form-hint" role="status">{importProgress}</p>}
            {importing && <button type="button" className="gi-button gi-button-outline" onClick={() => importController.current?.abort()}>Cancel PDF import</button>}
            {importError && <p className="gi-error" role="alert">{importError}</p>}
            {suggestions && <div className="gi-po-results">
              <p>{Object.values(suggestions).some(Boolean) ? 'Suggested details found. Apply them, then review and complete the order.' : 'No fields could be identified confidently. Use the recognised text below and enter the details yourself.'}</p>
              <dl>{[['title', 'Order / job name'], ['order_date', 'Order date'], ['due_date', 'Due date'], ['value', 'Order value (INR)'], ['notes', 'Job details / notes']].map(([field, label]) => <div key={field}><dt>{label}</dt><dd>{suggestions[field] || 'Not identified'}</dd></div>)}</dl>
              {Object.values(suggestions).some(Boolean) && <button type="button" className="gi-button gi-button-outline" onClick={applySuggestions}>Apply suggested details</button>}
              <details><summary>Review recognised PDF text</summary><label className="gi-field">Recognised text<textarea readOnly rows={8} value={pdfText} /></label></details>
            </div>}
          </div>}
          <label className="gi-field">Order / job name<input name="title" value={orderFields.title} onChange={changeOrderField} placeholder="e.g. Stainless-steel helical screw" required maxLength={200} autoFocus /></label>
          <label className="gi-field">Company<select name="company_id" value={orderFields.company_id} onChange={changeOrderField} required><option value="" disabled>Select a company</option>{companies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label>
          <label className="gi-field">Work location (optional)<input name="work_location" value={orderFields.work_location} onChange={changeOrderField} placeholder="Workshop or site where this job is being done" maxLength={500} /></label>
          <div className="gi-form-grid"><label className="gi-field">Order value (INR)<input name="value" type="number" min="0" max="999999999.99" step="0.01" value={orderFields.value} onChange={changeOrderField} required /></label><label className="gi-field">Status<select name="status" value={orderFields.status} onChange={changeOrderField}>{['New', 'In progress', 'Completed', 'Cancelled'].map(status => <option key={status}>{status}</option>)}</select></label></div>
          <label className="gi-field">GST status<select name="gst_status" value={orderFields.gst_status} onChange={changeOrderField} required={!editing}><option value="">{editing ? 'Unknown - review this order' : 'Select GST status'}</option><option value="gst">GST order - 18% added</option><option value="cash">Non-GST / cash order</option></select></label>
          <p className="gi-form-hint">Enter the order value before GST. {orderFields.gst_status === 'gst' && orderFields.value !== '' ? `Estimated GST: ${money(orderGst(orderFields))}; total including GST: ${money(Number(orderFields.value) + orderGst(orderFields))}.` : 'GST is estimated at 18% for GST orders.'} Review imported PDF amounts before applying them.</p>
          <div className="gi-form-grid"><label className="gi-field">Order date<input name="order_date" type="date" value={orderFields.order_date} onChange={changeOrderField} required /></label><label className="gi-field">Due date (optional)<input name="due_date" type="date" value={orderFields.due_date} onChange={changeOrderField} /></label></div>
          <label className="gi-field">Job details / notes (optional)<textarea name="notes" rows={3} maxLength={4000} value={orderFields.notes} onChange={changeOrderField} placeholder="Material, dimensions, quantities or special instructions" /></label>
        </> : <>
          <label className="gi-field">{kind === 'payment' ? 'Payment description' : 'What was the money spent on?'}<input name="description" placeholder={kind === 'payment' ? 'e.g. Advance received by bank transfer' : 'e.g. SS material purchased for this job'} required maxLength={300} autoFocus /></label>
          <div className="gi-form-grid"><label className="gi-field">Amount (INR)<input name="amount" type="number" min="0.01" max="999999999.99" step="0.01" required /></label><label className="gi-field">Date<input name="entry_date" type="date" defaultValue={today()} required /></label></div>
          {kind === 'expense' && <label className="gi-field">Expense category<select name="category">{['Material', 'Labour', 'Machining', 'Transport', 'Welding', 'Utilities', 'Other'].map(category => <option key={category}>{category}</option>)}</select></label>}
          <p className="gi-form-hint">This entry will be linked to {order.client}’s order: {order.title}.</p>
        </>}
        {error && <p className="gi-error" role="alert">{error}</p>}
        <div className="gi-dialog-actions"><button type="button" className="gi-button gi-button-outline" disabled={busy || importing} onClick={onClose}>Cancel</button><button className="gi-button gi-button-dark" disabled={busy || importing}>{busy ? 'Saving…' : isOrder ? 'Save order' : 'Save entry'}</button></div>
      </form>
    </dialog>
  );
}
