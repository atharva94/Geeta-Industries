import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, Pencil, Plus, ReceiptIndianRupee, RefreshCw, Search, Wallet } from 'lucide-react';
import { supabase } from './lib/supabase';
import { fetchBusinessRecords, filterExpensesByMonth, filterOrders, filterOrdersByMonth } from './lib/businessData';
import { businessSummary, money } from './utils/ledger';
import LedgerDialog from './components/LedgerDialog';
import CompanyDialog from './components/CompanyDialog';
import OrderDetails from './components/OrderDetails';
import OrderTable from './components/OrderTable';
import BusinessExpenses from './components/BusinessExpenses';
import MonthlyExpenses from './components/MonthlyExpenses';
import { businessChecklistPayments } from './lib/monthlyExpenses';

const initialFilters = { search: '', status: 'All statuses', location: '', payment: 'all', dueFrom: '', dueTo: '', minValue: '', maxValue: '' };

export default function Business({ userId }) {
  const [orders, setOrders] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [otherExpenses, setOtherExpenses] = useState([]);
  const [monthlyItems, setMonthlyItems] = useState([]);
  const [monthlyTargets, setMonthlyTargets] = useState([]);
  const [monthlyPayments, setMonthlyPayments] = useState([]);
  const [activeView, setActiveView] = useState('orders');
  const [companyId, setCompanyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [month, setMonth] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [selectedId, setSelectedId] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const requestId = useRef(0);
  const registerHeading = useRef(null);
  const orderTrigger = useRef(null);
  const returningToOrders = useRef(false);
  const dialogTrigger = useRef(null);
  const returningFromDialog = useRef(false);
  const orderDialogClose = useRef(null);
  const selectedCompany = companies.find(company => company.id === companyId);
  const selectedOrder = orders.find(order => order.id === selectedId && (!companyId || order.company_id === companyId)
    && (!month || order.order_date.startsWith(`${month}-`)));

  const loadOrders = useCallback(() => {
    const currentRequest = ++requestId.current;
    return fetchBusinessRecords(supabase, userId)
      .then(data => {
        if (currentRequest === requestId.current) {
          setCompanies(data.companies);
          setOrders(data.orders);
          setOtherExpenses(data.otherExpenses);
          setMonthlyItems(data.monthlyItems);
          setMonthlyTargets(data.monthlyTargets);
          setMonthlyPayments(data.monthlyPayments);
        }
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
    if (activeView === 'orders' && !loading && !selectedOrder && returningToOrders.current) {
      if (orderTrigger.current?.isConnected) orderTrigger.current.focus();
      else registerHeading.current?.focus();
      returningToOrders.current = false;
    }
  }, [activeView, loading, selectedOrder]);

  useEffect(() => {
    if (!dialog && returningFromDialog.current) {
      if (dialogTrigger.current?.isConnected && !dialogTrigger.current.disabled) dialogTrigger.current.focus();
      else orderDialogClose.current?.focus();
      returningFromDialog.current = false;
    }
  }, [dialog]);

  function selectOrder(id, trigger) {
    orderTrigger.current = trigger;
    setSelectedId(id);
  }

  function returnToOrders() {
    returningToOrders.current = true;
    setSelectedId(null);
  }

  function openDialog(kind, order = null) {
    dialogTrigger.current = document.activeElement;
    setDialog({ kind, order });
    setNotice('');
  }

  function closeDialog() {
    returningFromDialog.current = true;
    setDialog(null);
  }

  function saved(id, orderCompanyId) {
    if (dialog?.kind === 'order' && !dialog.order) orderTrigger.current = dialogTrigger.current;
    closeDialog();
    setNotice('Saved successfully.');
    if (companyId && orderCompanyId) setCompanyId(orderCompanyId);
    setSelectedId(id);
    refreshOrders();
  }

  function companySaved(id) {
    closeDialog();
    setNotice('Company saved successfully.');
    setCompanyId(id);
    setSelectedId(null);
    refreshOrders();
  }

  function changeFilter(field, value) {
    setFilters(current => ({ ...current, [field]: value }));
    setSelectedId(null);
  }

  function changeMonth(value) {
    setMonth(value);
    setSelectedId(null);
  }

  const companyOrders = companyId ? orders.filter(order => order.company_id === companyId) : orders;
  const monthOrders = filterOrdersByMonth(companyOrders, month);
  const monthExpenses = filterExpensesByMonth(otherExpenses, month);
  const checklistPayments = businessChecklistPayments(monthlyItems, monthlyPayments, month);
  const totals = businessSummary(monthOrders, companyId ? [] : [...monthExpenses, ...checklistPayments]);
  const unknownGst = monthOrders.filter(order => !order.gst_status).length;
  const invalidDue = filters.dueFrom && filters.dueTo && filters.dueFrom > filters.dueTo;
  const invalidValue = [filters.minValue, filters.maxValue].some(value => value !== '' && (!Number.isFinite(Number(value)) || Number(value) < 0))
    || (filters.minValue !== '' && filters.maxValue !== '' && Number(filters.minValue) > Number(filters.maxValue));
  const filterError = invalidDue ? 'The due date start must be on or before the end date.'
    : invalidValue ? 'Enter non-negative order values, with the minimum no greater than the maximum.' : '';
  const filtered = filterError ? [] : filterOrders(monthOrders, filters);
  const activeMoreFilters = [filters.location.trim(), filters.payment !== 'all', filters.dueFrom, filters.dueTo, filters.minValue, filters.maxValue].filter(Boolean).length;
  const metrics = [
    { title: 'Total order value', value: totals.value, icon: BriefcaseBusiness, hint: `${monthOrders.length} ${monthOrders.length === 1 ? 'order' : 'orders'} before GST` },
    { title: 'Payments received', value: totals.received, icon: ArrowDownLeft, hint: 'All recorded customer payments', positive: true },
    { title: 'Money spent', value: totals.spent, icon: ArrowUpRight, hint: companyId ? 'Job expenses only; general expenses excluded' : `Job and other expenses (${money(totals.otherSpent)} other)` },
    { title: 'Estimated earnings', value: totals.estimatedEarnings, icon: Wallet, hint: 'Order value before GST minus expenses, including cancelled orders' },
    { title: 'Estimated GST on orders', value: totals.gst, icon: ReceiptIndianRupee, hint: `18% on GST orders, before tax credits${unknownGst ? `; ${unknownGst} unknown` : ''}. Not actual tax payable.` }
  ];

  return (
    <main className="gi-business">
      <div className="gi-business-title"><div><p className="gi-eyebrow">YOUR BUSINESS, AT A GLANCE</p><h1>All business<span>.</span></h1><p>Every company, order and work location in one place.</p></div><div className="gi-detail-actions"><button className="gi-button gi-button-outline" disabled={loading || Boolean(error)} onClick={() => openDialog('company')}><Plus size={18} aria-hidden="true" /> Add company</button><button className="gi-button gi-button-dark" disabled={loading || Boolean(error) || companies.length === 0} onClick={() => openDialog('order')}><Plus size={18} aria-hidden="true" /> Add order</button></div></div>
      <section className="gi-company-panel" aria-labelledby="company-heading">
        <div className="gi-company-picker"><div><h2 id="company-heading">Companies</h2><p>Select a company to see only its orders and totals.</p></div><label className="gi-field"><span className="gi-sr-only">Choose company</span><select value={companyId} disabled={loading || Boolean(error)} onChange={event => { setCompanyId(event.target.value); setSelectedId(null); }}><option value="">All companies</option>{companies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}</select></label></div>
        {selectedCompany ? <div className="gi-company-details"><div><h3>{selectedCompany.name}</h3><dl><div><dt>Contact</dt><dd>{selectedCompany.contact_person || 'Not specified'}</dd></div><div><dt>Phone</dt><dd>{selectedCompany.phone || 'Not specified'}</dd></div><div><dt>Email</dt><dd>{selectedCompany.email || 'Not specified'}</dd></div><div><dt>Address</dt><dd>{selectedCompany.address || 'Not specified'}</dd></div></dl></div><button className="gi-button gi-button-outline" onClick={() => openDialog('company', selectedCompany)}><Pencil size={15} aria-hidden="true" /> Edit company</button></div> : !loading && !error && companies.length === 0 ? <p className="gi-company-empty">Add a company to start recording its orders.</p> : null}
      </section>
      <section className="gi-period-filter" aria-label="Order month">
        <label className="gi-field">Order month<input type="month" value={month} onChange={event => changeMonth(event.target.value)} /></label>
        <button className="gi-button gi-button-outline" onClick={() => changeMonth('')} disabled={!month}>All months</button>
        <p>Totals include all payments and job expenses for orders in {month ? 'the selected month' : 'all months'}. Other expenses and business checklist payments use their payment date and are excluded when a company is selected. Table filters do not change totals.</p>
      </section>
      <div className="gi-metrics">{metrics.map(({ title, value, icon: Icon, hint, positive }) => <article key={title}><div><span>{title}</span><Icon size={18} aria-hidden="true" /></div><strong className={positive ? 'gi-positive' : ''}>{loading || error ? 'Unavailable' : money(value)}</strong><p>{loading ? 'Loading records…' : error ? 'Refresh to load current totals' : hint}</p></article>)}</div>
      <div className="gi-business-views" role="group" aria-label="Business register view"><button type="button" aria-pressed={activeView === 'orders'} onClick={() => setActiveView('orders')}>Orders</button><button type="button" aria-pressed={activeView === 'expenses'} onClick={() => setActiveView('expenses')}>Other expenses</button><button type="button" aria-pressed={activeView === 'monthly'} onClick={() => setActiveView('monthly')}>Monthly checklist</button></div>
      {activeView === 'orders' ? <div className="gi-order-register">
        <div className="gi-register-header"><div><h2 ref={registerHeading} tabIndex={-1}>Order register</h2><p>Track the job, then follow the money.</p></div><button className="gi-icon-button" aria-label="Refresh business records" disabled={loading} onClick={refreshOrders}><RefreshCw size={18} /></button></div>
        <div className="gi-register-filters"><label className="gi-search"><Search size={18} aria-hidden="true" /><input aria-label="Search orders or clients" type="search" placeholder="Search orders or clients…" value={filters.search} onChange={event => changeFilter('search', event.target.value)} /></label><label className="gi-status-filter"><span className="gi-sr-only">Filter by status</span><select value={filters.status} onChange={event => changeFilter('status', event.target.value)}>{['All statuses', 'New', 'In progress', 'Completed', 'Cancelled'].map(value => <option key={value}>{value}</option>)}</select></label></div>
        <details className="gi-more-filters"><summary>More filters{activeMoreFilters ? ` (${activeMoreFilters} active)` : ''}</summary><div className="gi-filter-grid">
          <label className="gi-field">Work location<input type="search" value={filters.location} onChange={event => changeFilter('location', event.target.value)} placeholder="Search location" /></label>
          <label className="gi-field">Payment status<select value={filters.payment} onChange={event => changeFilter('payment', event.target.value)}><option value="all">All payments</option><option value="unpaid">Unpaid</option><option value="partial">Partially paid</option><option value="paid">Paid / no balance due</option></select></label>
          <label className="gi-field">Due from<input type="date" value={filters.dueFrom} aria-invalid={Boolean(invalidDue)} onChange={event => changeFilter('dueFrom', event.target.value)} /></label>
          <label className="gi-field">Due to<input type="date" value={filters.dueTo} aria-invalid={Boolean(invalidDue)} onChange={event => changeFilter('dueTo', event.target.value)} /></label>
          <label className="gi-field">Minimum order value (INR)<input type="number" min="0" step="0.01" value={filters.minValue} aria-invalid={Boolean(invalidValue)} onChange={event => changeFilter('minValue', event.target.value)} /></label>
          <label className="gi-field">Maximum order value (INR)<input type="number" min="0" step="0.01" value={filters.maxValue} aria-invalid={Boolean(invalidValue)} onChange={event => changeFilter('maxValue', event.target.value)} /></label>
        </div><button className="gi-button gi-button-outline" onClick={() => { setFilters(initialFilters); setSelectedId(null); }}>Clear table filters</button></details>
        {notice && <p className="gi-save-notice" role="status">{notice}</p>}
        {error ? <div className="gi-empty-state"><p className="gi-error" role="alert">{error}</p><button className="gi-button gi-button-outline" onClick={refreshOrders}>Try again</button></div>
          : loading ? <div className="gi-empty-state" role="status">Loading your business records…</div>
          : filterError ? <div className="gi-empty-state"><p className="gi-error" role="alert">{filterError}</p></div>
          : filtered.length === 0 ? <div className="gi-empty-state"><span className="gi-empty-icon"><BriefcaseBusiness size={30} aria-hidden="true" /></span><h3>{companyOrders.length === 0 ? 'No orders yet.' : 'No matching orders.'}</h3><p>{companyOrders.length === 0 ? 'Add an order to record its location, payments and expenses.' : 'Try a different month or table filter.'}</p>{companyOrders.length === 0 && (companies.length ? <button className="gi-button gi-button-dark" onClick={() => openDialog('order')}><Plus size={17} aria-hidden="true" /> Add order</button> : <button className="gi-button gi-button-dark" onClick={() => openDialog('company')}><Plus size={17} aria-hidden="true" /> Add company</button>)}</div>
          : <OrderTable orders={filtered} selectedId={selectedId} onSelect={selectOrder} />}
        <div className="gi-register-footer"><span>{loading || error ? 'Records not loaded' : filterError ? 'Correct the table filters' : `${filtered.length} of ${monthOrders.length} orders`}</span><span>Private workspace · Amounts in INR</span></div>
      </div> : activeView === 'expenses' ? <BusinessExpenses expenses={monthExpenses} userId={userId} loading={loading} error={error} companySelected={Boolean(companyId)} onChanged={refreshOrders} />
        : <MonthlyExpenses items={monthlyItems} targets={monthlyTargets} payments={monthlyPayments} userId={userId} loading={loading} error={error} companySelected={Boolean(companyId)} onChanged={refreshOrders} />}
      {activeView === 'orders' && selectedOrder && <OrderDetails key={selectedOrder.id} order={selectedOrder} userId={userId} loading={loading} loadError={error} closeButton={orderDialogClose} onEdit={() => openDialog('order', selectedOrder)} onEntry={kind => openDialog(kind, selectedOrder)} onClose={returnToOrders} onChanged={refreshOrders} />}
      {dialog?.kind === 'company' ? <CompanyDialog company={dialog.order} userId={userId} onClose={closeDialog} onSaved={companySaved} />
        : dialog && <LedgerDialog {...dialog} companies={companies} companyId={companyId} userId={userId} onClose={closeDialog} onSaved={saved} />}
    </main>
  );
}
