import { ChevronRight } from 'lucide-react';
import { displayDate, money, orderSummary } from '../utils/ledger';

export default function OrderTable({ orders, selectedId, onSelect }) {
  return (
    <div className="gi-table-scroll">
      <table className="gi-order-table" role="table">
        <caption className="gi-sr-only">Orders with values, payments received and expenses in Indian rupees</caption>
        <thead role="rowgroup">
          <tr role="row">
            {['Order / client', 'Status', 'Order value', 'Received', 'Spent', 'Details'].map(label => (
              <th key={label} role="columnheader" scope="col">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {orders.map(order => {
            const summary = orderSummary(order);
            return (
              <tr key={order.id} role="row" className={selectedId === order.id ? 'is-selected' : ''}>
                <td role="cell">
                  <button className="gi-order-name" onClick={event => onSelect(order.id, event.currentTarget)}>{order.title}</button>
                  <span className="gi-table-client">{order.client} · {displayDate(order.order_date)}</span>
                  <span className="gi-table-client">Work location: {order.work_location || 'Not specified'}</span>
                  <span className="gi-table-client">{order.gst_status === 'gst' ? 'GST: 18% added' : order.gst_status === 'cash' ? 'Non-GST / cash' : 'GST status unknown'}</span>
                </td>
                <td role="cell">
                  <span className="gi-cell-label" aria-hidden="true">Status</span>
                  <span className={`gi-status-badge gi-status-${order.status.toLowerCase().replaceAll(' ', '-')}`}>{order.status}</span>
                </td>
                <td role="cell"><span className="gi-cell-label" aria-hidden="true">Order value</span>{money(order.value)}</td>
                <td role="cell" className="gi-positive"><span className="gi-cell-label" aria-hidden="true">Received</span>{money(summary.received)}</td>
                <td role="cell"><span className="gi-cell-label" aria-hidden="true">Spent</span>{money(summary.spent)}</td>
                <td role="cell">
                  <button className="gi-icon-button gi-view-order" aria-label={`View ${order.title}`} onClick={event => onSelect(order.id, event.currentTarget)}>
                    <span className="gi-mobile-action">View order</span><ChevronRight size={19} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
