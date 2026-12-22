import { useEffect, useState } from 'react';
import { Inbox, RefreshCw } from 'lucide-react';
import { supabase } from './lib/supabase';
import { inquiryStatuses } from './lib/inquiries';

const pageSize = 20;

export default function Inquiries() {
  const [records, setRecords] = useState([]);
  const [count, setCount] = useState(0);
  const [offsets, setOffsets] = useState([0]);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [notice, setNotice] = useState('');
  const page = offsets.length - 1;
  const offset = offsets[page];

  useEffect(() => {
    let active = true;
    supabase.from('inquiries').select('*', { count: 'exact' }).order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize - 1)
      .then(({ data, error: loadError, count: total }) => {
        if (loadError) throw loadError;
        if (!Array.isArray(data) || !Number.isInteger(total)) throw new Error('The server did not return a complete inquiry page.');
        if (active) { setRecords(data); setCount(total); }
      }).catch(err => {
        if (active) setError(`Could not load inquiries: ${err.message}`);
      }).finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [offset, attempt]);

  function refresh() {
    setLoading(true);
    setError('');
    setSaveError('');
    setNotice('');
    setAttempt(attempt + 1);
  }

  function movePage(nextOffsets) {
    setLoading(true);
    setError('');
    setSaveError('');
    setNotice('');
    setOffsets(nextOffsets);
  }

  async function changeStatus(id, status) {
    setSavingId(id);
    setSaveError('');
    setNotice('');
    try {
      const { data, error: updateError } = await supabase.from('inquiries').update({ status }).eq('id', id).select('id,status').single();
      if (updateError) throw updateError;
      setRecords(current => current.map(record => record.id === id ? { ...record, status: data.status } : record));
      setNotice('Inquiry status saved.');
    } catch (err) {
      setSaveError(`Could not update the inquiry: ${err.message}. Please try again.`);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="gi-business">
      <div className="gi-business-title"><div><p className="gi-eyebrow">FROM YOUR COMPANY WEBSITE</p><h1>Inquiries<span>.</span></h1><p>New requirements, ready for a conversation.</p></div><button className="gi-button gi-button-outline" disabled={loading || Boolean(savingId)} onClick={refresh}><RefreshCw size={17} aria-hidden="true" /> Refresh inquiries</button></div>
      {saveError && <p className="gi-error" role="alert">{saveError}</p>}
      {notice && <p className="gi-save-notice" role="status">{notice}</p>}
      <div className="gi-order-register" aria-busy={loading}>
        <div className="gi-register-header"><div><h2>Customer inbox</h2><p>Contact details and requirements are private to the owner.</p></div><Inbox size={24} aria-hidden="true" /></div>
        {error ? <div className="gi-empty-state"><p className="gi-error" role="alert">{error}</p><button className="gi-button gi-button-outline" onClick={refresh}>Try again</button></div>
          : loading ? <div className="gi-empty-state" role="status">Loading inquiries...</div>
          : records.length === 0 ? <div className="gi-empty-state"><h3>{count === 0 ? 'Your next conversation starts here.' : 'No inquiries on this page.'}</h3><p>{count === 0 ? 'Inquiries sent through the company website will appear here.' : 'Use Previous to return to earlier results.'}</p><a className="gi-button gi-button-outline" href="#inquiry">View inquiry page</a></div>
          : <ul className="gi-inquiry-list">{records.map(record => <li key={record.id}>
            <div className="gi-inquiry-record-header"><div><p className="gi-eyebrow">{record.service}</p><h3>{record.name}</h3>{record.company && <p>{record.company}</p>}<time dateTime={record.created_at}>{new Date(record.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time></div><label className="gi-field">Status for {record.name}<select aria-label={`Status for inquiry from ${record.name}`} value={record.status} disabled={Boolean(savingId)} onChange={event => changeStatus(record.id, event.target.value)}>{inquiryStatuses.map(status => <option key={status}>{status}</option>)}</select>{savingId === record.id && <span role="status">Saving status...</span>}</label></div>
            <div className="gi-inquiry-links"><a href={`tel:${record.phone.replace(/[^\d+]/g, '')}`}>{record.phone}</a>{record.email && <a href={`mailto:${encodeURIComponent(record.email)}`}>{record.email}</a>}</div>
            {(record.material || record.quantity) && <p className="gi-inquiry-specs">{record.material && <span><strong>Material:</strong> {record.material}</span>}{record.quantity && <span><strong>Quantity:</strong> {record.quantity}</span>}</p>}
            <details><summary>View requirement</summary><p className="gi-inquiry-message">{record.requirements}</p></details>
          </li>)}</ul>}
        <div className="gi-register-footer gi-inquiry-pagination"><span>{loading || error ? 'Inquiries not loaded' : `${count} ${count === 1 ? 'inquiry' : 'inquiries'} · Page ${page + 1}`}</span><div><button className="gi-button gi-button-outline" disabled={loading || Boolean(savingId) || page === 0} onClick={() => movePage(offsets.slice(0, -1))}>Previous</button><button className="gi-button gi-button-outline" disabled={loading || Boolean(savingId) || Boolean(error) || records.length === 0 || offset + records.length >= count} onClick={() => movePage([...offsets, offset + records.length])}>Next</button></div></div>
      </div>
    </main>
  );
}
