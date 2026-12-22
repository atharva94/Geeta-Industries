import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, Plus, RefreshCw, Search, Wallet } from 'lucide-react';
import { supabase } from './lib/supabase';
import { fetchBusinessRecords } from './lib/businessData';
import { businessSummary, money } from './utils/ledger';
import LedgerDialog from './components/LedgerDialog';
import OrderDetails from './components/OrderDetails';
import OrderTable from './components/OrderTable';

export default function Business({ userId }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All statuses');
  const [selectedId, setSelectedId] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const requestId = useRef(0);
  const details = useRef(null);
  const dialogTrigger = useRef(null);
  const selectedOrder = orders.find(order => order.id === selectedId);

  const loadOrders = useCallback(() => {
    const currentRequest = ++requestId.current;
    return fetchBusinessRecords(supabase, userId)
      .then(data => {
        if (currentRequest === requestId.current) setOrders(data);
      }).catch(err => {
        if (currentRequest === requestId.current) setError(`Could not load business records: ${err.message}`);
      }).finally(() => {
        if (currentRequest === requestId.current) setLoading(false);
      });
  }, [userId]);

  function refreshOrders() {
    setLoading(true);
    setError('');
    loadOrders();
  }

  useEffect(() => {
    loadOrders();
    return () => { requestId.current += 1; };
  }, [loadOrders]);

  useEffect(() => {
    if (selectedId && details.current) {
      details.current.scrollIntoView({ behavior: 'instant', block: 'start' });
      details.current.focus({ preventScroll: true });
    }
  }, [selectedId, selectedOrder?.id]);

  function openDialog(kind, order = null) {
    dialogTrigger.current = document.activeElement;
    setDialog({ kind, order });
    setNotice('');
  }

  function closeDialog() {
    setDialog(null);
    dialogTrigger.current?.focus();
  }

  function saved(id) {
    closeDialog();
    setNotice('Saved successfully.');
    setSelectedId(id);
    refreshOrders();
  }

  const totals = businessSummary(orders);
  const filtered = orders.filter(order => (status === 'All statuses' || order.status === status)
    && `${order.title} ${order.client} ${order.notes}`.toLowerCase().includes(search.toLowerCase()));
  const metrics = [
    { title: 'Total order value', value: totals.value, icon: BriefcaseBusiness, hint: `${orders.length} ${orders.length === 1 ? 'order' : 'orders'} in your register` },
    { title: 'Payments received', value: totals.received, icon: ArrowDownLeft, hint: 'All recorded customer payments', positive: true },
    { title: 'Money spent', value: totals.spent, icon: ArrowUpRight, hint: 'All recorded job expenses' },
    { title: 'Cash remaining', value: Math.round((totals.received - totals.spent) * 100) / 100, icon: Wallet, hint: `${money(totals.outstanding)} still to collect` }
  ];

  return (
    <main className="gi-business">
      <div className="gi-business-title"><div><p className="gi-eyebrow">YOUR BUSINESS, AT A GLANCE</p><h1>All business<span>.</span></h1><p>Every order. Every rupee. A clearer picture.</p></div><button className="gi-button gi-button-dark" onClick={() => openDialog('order')}><Plus size={18} aria-hidden="true" /> Add order</button></div>
      <div className="gi-metrics">{metrics.map(({ title, value, icon: Icon, hint, positive }) => <article key={title}><div><span>{title}</span><Icon size={18} aria-hidden="true" /></div><strong className={positive ? 'gi-positive' : ''}>{loading || error ? 'Unavailable' : money(value)}</strong><p>{loading ? 'Loading records…' : error ? 'Refresh to load current totals' : hint}</p></article>)}</div>
      <div className="gi-order-register">
        <div className="gi-register-header"><div><h2>Order register</h2><p>Track the job, then follow the money.</p></div><button className="gi-icon-button" aria-label="Refresh business records" disabled={loading} onClick={refreshOrders}><RefreshCw size={18} /></button></div>
        <div className="gi-register-filters"><label className="gi-search"><Search size={18} aria-hidden="true" /><input aria-label="Search orders or clients" type="search" placeholder="Search orders or clients…" value={search} onChange={event => setSearch(event.target.value)} /></label><label className="gi-status-filter"><span className="gi-sr-only">Filter by status</span><select value={status} onChange={event => setStatus(event.target.value)}>{['All statuses', 'New', 'In progress', 'Completed', 'Cancelled'].map(value => <option key={value}>{value}</option>)}</select></label></div>
        {notice && <p className="gi-save-notice" role="status">{notice}</p>}
        {error ? <div className="gi-empty-state"><p className="gi-error" role="alert">{error}</p><button className="gi-button gi-button-outline" onClick={refreshOrders}>Try again</button></div>
          : loading ? <div className="gi-empty-state" role="status">Loading your business records…</div>
          : filtered.length === 0 ? <div className="gi-empty-state"><span className="gi-empty-icon"><BriefcaseBusiness size={30} aria-hidden="true" /></span><h3>{orders.length === 0 ? 'Your next job starts here.' : 'No matching orders.'}</h3><p>{orders.length === 0 ? 'Add your first order, record payments and see exactly where the money goes.' : 'Try a different search or status filter.'}</p>{orders.length === 0 && <button className="gi-button gi-button-dark" onClick={() => openDialog('order')}><Plus size={17} aria-hidden="true" /> Add your first order</button>}</div>
          : <OrderTable orders={filtered} selectedId={selectedId} onSelect={setSelectedId} />}
        <div className="gi-register-footer"><span>{loading || error ? 'Records not loaded' : `${filtered.length} of ${orders.length} orders`}</span><span>Private workspace · Amounts in INR</span></div>
      </div>
      {!loading && !error && selectedOrder && <div ref={details} tabIndex={-1} className="gi-detail-anchor"><OrderDetails key={selectedOrder.id} order={selectedOrder} userId={userId} onEdit={() => openDialog('order', selectedOrder)} onEntry={kind => openDialog(kind, selectedOrder)} onClose={() => setSelectedId(null)} onChanged={refreshOrders} /></div>}
      {dialog && <LedgerDialog {...dialog} userId={userId} onClose={closeDialog} onSaved={saved} />}
    </main>
  );
}
