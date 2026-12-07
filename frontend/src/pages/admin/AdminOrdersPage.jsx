import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrders } from '../../api/orderApi';
import { getUsers } from '../../api/userApi';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import OrderStatus from '../../components/order/OrderStatus';
import { formatDate } from '../../utils/formatDate';
import { formatPrice } from '../../utils/formatPrice';

function itemCount(order) {
  return (order.items || []).reduce(
    (total, item) => total + (Number.isSafeInteger(Number(item.quantity)) ? Number(item.quantity) : 0),
    0,
  );
}

export default function AdminOrdersPage() {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [retryNumber, setRetryNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setCustomersLoading(true);
    setCustomersError(null);
    getUsers({ signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        if (!Array.isArray(result)) throw new Error('The customer response was invalid.');
        setCustomers(result);
        setCustomersLoading(false);
      })
      .catch((error) => {
        if (!active || controller.signal.aborted || error?.kind === 'aborted') return;
        setCustomersError(error);
        setCustomersLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryNumber]);

  useEffect(() => {
    if (!selectedCustomerId) {
      setOrders([]);
      setOrdersLoading(false);
      setOrdersError(null);
      return undefined;
    }

    const customerId = Number(selectedCustomerId);
    const controller = new AbortController();
    let active = true;
    setOrders([]);
    setOrdersLoading(true);
    setOrdersError(null);
    getOrders(customerId, { signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        if (!Array.isArray(result)) throw new Error('The orders response was invalid.');
        setOrders(result.filter((order) => Number(order.userId) === customerId));
        setOrdersLoading(false);
      })
      .catch((error) => {
        if (!active || controller.signal.aborted || error?.kind === 'aborted') return;
        setOrdersError(error);
        setOrdersLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedCustomerId, retryNumber]);

  const selectedCustomer = customers.find(
    (customer) => Number(customer.id) === Number(selectedCustomerId),
  );
  const visibleOrders = useMemo(
    () => {
      const sorted = [...orders].sort(
        (first, second) => new Date(second.createdAt) - new Date(first.createdAt),
      );
      return statusFilter === 'all'
        ? sorted
        : sorted.filter((order) => order.status === statusFilter);
    },
    [orders, statusFilter],
  );

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">Customer-scoped records</p>
          <h1>ORDERS</h1>
          <p>Choose a customer to retrieve their actual orders from the backend.</p>
        </div>
      </header>

      {customersLoading ? <LoadingState label="Loading customers…" /> : null}
      {!customersLoading && customersError ? (
        <ErrorState error={customersError} onRetry={() => setRetryNumber((value) => value + 1)} />
      ) : null}
      {!customersLoading && !customersError ? (
        <>
          <div className="admin-toolbar admin-toolbar--orders">
            <label>
              <span>Customer</span>
              <select
                onChange={(event) => {
                  setSelectedCustomerId(event.target.value);
                  setStatusFilter('all');
                }}
                value={selectedCustomerId}
              >
                <option value="">Select a customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.firstName} {customer.lastName} · #{customer.id}
                  </option>
                ))}
              </select>
            </label>
            {selectedCustomerId && orders.length > 0 ? (
              <label>
                <span>Filter by status</span>
                <select
                  onChange={(event) => setStatusFilter(event.target.value)}
                  value={statusFilter}
                >
                  <option value="all">All statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="SHIPPED">Shipped</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </label>
            ) : null}
          </div>

          {customers.length === 0 ? (
            <EmptyState title="No customers yet">Create a customer profile before inspecting orders.</EmptyState>
          ) : null}
          {selectedCustomer ? (
            <p className="admin-scoped-note">
              Showing orders for {selectedCustomer.firstName} {selectedCustomer.lastName}
              {' '}(customer #{selectedCustomer.id}). This is not a global order list.
            </p>
          ) : null}
          {selectedCustomerId && ordersLoading ? <LoadingState label="Loading this customer's orders…" /> : null}
          {selectedCustomerId && !ordersLoading && ordersError ? (
            <ErrorState error={ordersError} onRetry={() => setRetryNumber((value) => value + 1)} />
          ) : null}
          {selectedCustomerId && !ordersLoading && !ordersError && visibleOrders.length === 0 ? (
            <EmptyState title={orders.length ? 'No orders match this status' : 'No orders for this customer'}>
              {orders.length ? 'Choose another status to see more orders.' : 'Orders will appear when this customer checks out.'}
            </EmptyState>
          ) : null}
          {selectedCustomerId && !ordersLoading && !ordersError && visibleOrders.length > 0 ? (
            <>
              <p aria-live="polite" className="admin-result-count">
                {visibleOrders.length} of {orders.length} orders for this customer
              </p>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Order</th>
                      <th scope="col">Customer</th>
                      <th scope="col">Date</th>
                      <th scope="col">Status</th>
                      <th className="admin-table__numeric" scope="col">Items</th>
                      <th className="admin-table__numeric" scope="col">Total</th>
                      <th scope="col"><span className="visually-hidden">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleOrders.map((order) => (
                      <tr key={order.id}>
                        <th data-label="Order" scope="row">#{order.id}</th>
                        <td data-label="Customer">
                          {selectedCustomer.firstName} {selectedCustomer.lastName}
                        </td>
                        <td data-label="Date">{formatDate(order.createdAt)}</td>
                        <td data-label="Status"><OrderStatus status={order.status} /></td>
                        <td className="admin-table__numeric" data-label="Items">{itemCount(order)}</td>
                        <td className="admin-table__numeric" data-label="Total">{formatPrice(order.totalPrice)}</td>
                        <td className="admin-table__actions" data-label="Actions">
                          <Link className="text-link" to={`/admin/orders/${order.id}`}>View order</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </>
      ) : null}

      <p className="admin-note">
        The API requires a userId on every order-list request and exposes no
        global order endpoint. Choosing a customer here does not change the
        storefront demonstration profile.
      </p>
    </section>
  );
}
