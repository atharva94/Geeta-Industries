import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function CompanyDialog({ company, userId, onClose, onSaved }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(['name', 'contact_person', 'phone', 'email', 'address']
      .map(field => [field, String(form.get(field)).trim()]));
    if (!values.name) {
      setError('Enter a company name, not just spaces.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const result = company
        ? await supabase.from('companies').update(values).eq('id', company.id).eq('owner_id', userId).select('id').single()
        : await supabase.from('companies').insert({ ...values, owner_id: userId }).select('id').single();
      if (result.error) {
        if (result.error.code === '23505') throw new Error('A company with this name already exists.');
        throw result.error;
      }
      onSaved(result.data.id);
    } catch (err) {
      setError(`Could not save company: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="gi-dialog" aria-labelledby="company-dialog-title" onCancel={event => { if (busy) event.preventDefault(); else onClose(); }}>
      <div className="gi-dialog-header"><div><p className="gi-eyebrow">BUSINESS REGISTER</p><h2 id="company-dialog-title">{company ? 'Edit company' : 'Add company'}</h2></div><button className="gi-icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose}><X size={21} aria-hidden="true" /></button></div>
      <form onSubmit={submit}>
        <label className="gi-field">Company name<input name="name" defaultValue={company?.name || ''} maxLength={200} required autoFocus /></label>
        <label className="gi-field">Contact person (optional)<input name="contact_person" defaultValue={company?.contact_person || ''} maxLength={200} /></label>
        <div className="gi-form-grid"><label className="gi-field">Phone (optional)<input name="phone" type="tel" defaultValue={company?.phone || ''} maxLength={50} /></label><label className="gi-field">Email (optional)<input name="email" type="email" defaultValue={company?.email || ''} maxLength={254} /></label></div>
        <label className="gi-field">Address (optional)<textarea name="address" rows={3} defaultValue={company?.address || ''} maxLength={1000} /></label>
        {error && <p className="gi-error" role="alert">{error}</p>}
        <div className="gi-dialog-actions"><button type="button" className="gi-button gi-button-outline" disabled={busy} onClick={onClose}>Cancel</button><button className="gi-button gi-button-dark" disabled={busy}>{busy ? 'Saving…' : 'Save company'}</button></div>
      </form>
    </dialog>
  );
}
