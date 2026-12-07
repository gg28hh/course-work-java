import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrders } from '../../api/orderApi';
import { getUser } from '../../api/userApi';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import OrderStatus from '../../components/order/OrderStatus';
import { formatDate } from '../../utils/formatDate';
import { formatPrice } from '../../utils/formatPrice';

const MAX_INTEGER = 2_147_483_647;

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INTEGER ? id : null;
}

function itemCount(order) {
  return (order.items || []).reduce(
    (total, item) => total + (Number.isSafeInteger(Number(item.quantity)) ? Number(item.quantity) : 0),
    0,
  );
}

export default function AdminCustomerDetailsPage() {
  const { id: rawId } = useParams();
  const customerId = parseId(rawId);
  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState([]);
  const [customerError, setCustomerError] = useState(null);
  const [ordersError, setOrdersError] = useState(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [retryNumber, setRetryNumber] = useState(0);

  useEffect(() => {
    if (customerId === null) {
      setCustomerLoading(false);
      setOrdersLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    setCustomerLoading(true);
    setOrdersLoading(true);
    setCustomerError(null);
    setOrdersError(null);
    setCustomer(null);
    setOrders([]);

    getUser(customerId, { signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        if (Number(result?.id) !== customerId) {
          throw new Error('The customer response did not match the requested ID.');
        }
        setCustomer(result);
        setCustomerLoading(false);
      })
      .catch((error) => {
        if (!active || controller.signal.aborted || error?.kind === 'aborted') return;
        setCustomerError(error);
        setCustomerLoading(false);
      });

    getOrders(customerId, { signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        if (!Array.isArray(result)) {
          throw new Error('The customer orders response had an unexpected format.');
        }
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
  }, [customerId, retryNumber]);

  if (customerId === null) {
    return (
      <section className="admin-page">
        <h1>CUSTOMER DETAILS</h1>
        <p className="admin-feedback admin-feedback--error" role="alert">
          Enter a positive customer ID within the backend integer range.
        </p>
        <Link className="text-link" to="/admin/customers">Back to customers</Link>
      </section>
    );
  }

  if (customerLoading) {
    return (
      <section className="admin-page">
        <h1>CUSTOMER DETAILS</h1>
        <LoadingState label="Loading customer…" />
      </section>
    );
  }

  if (customerError) {
    return (
      <section className="admin-page">
        <h1>CUSTOMER DETAILS</h1>
        <ErrorState
          error={customerError}
          onRetry={() => setRetryNumber((value) => value + 1)}
        />
        <Link className="text-link" to="/admin/customers">Back to customers</Link>
      </section>
    );
  }

  if (!customer) {
    return (
      <section className="admin-page">
        <h1>CUSTOMER DETAILS</h1>
        <EmptyState title="Customer not found">No matching customer record is available.</EmptyState>
        <Link className="text-link" to="/admin/customers">Back to customers</Link>
      </section>
    );
  }

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">Customer #{customer.id}</p>
          <h1>{customer.firstName} {customer.lastName}</h1>
          <p>{customer.email}</p>
        </div>
        <Link className="text-link" to="/admin/customers">Back to customers</Link>
      </header>

      <dl className="admin-detail-strip">
        <div><dt>Customer ID</dt><dd>#{customer.id}</dd></div>
        <div><dt>Email</dt><dd>{customer.email}</dd></div>
        <div><dt>Created</dt><dd>{customer.createdAt ? formatDate(customer.createdAt) : 'Date unavailable'}</dd></div>
        <div><dt>Orders</dt><dd>{ordersLoading ? 'Loading…' : ordersError ? 'Unavailable' : orders.length}</dd></div>
      </dl>

      <section aria-labelledby="customer-orders-title" className="admin-section">
        <div className="admin-section__heading">
          <div>
            <p className="eyebrow">Customer history</p>
            <h2 id="customer-orders-title">Orders</h2>
          </div>
          <p>Only orders belonging to customer #{customer.id} are shown.</p>
        </div>
        {ordersLoading ? <LoadingState label="Loading this customer's orders…" /> : null}
        {!ordersLoading && ordersError ? (
          <ErrorState
            error={ordersError}
            onRetry={() => setRetryNumber((value) => value + 1)}
          />
        ) : null}
        {!ordersLoading && !ordersError && orders.length === 0 ? (
          <EmptyState title="No orders for this customer">Orders will appear when this customer checks out.</EmptyState>
        ) : null}
        {!ordersLoading && !ordersError && orders.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status</th>
                  <th className="admin-table__numeric" scope="col">Items</th>
                  <th className="admin-table__numeric" scope="col">Total</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <th data-label="Order" scope="row">#{order.id}</th>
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
        ) : null}
      </section>

      <p className="admin-note">
        Customer inspection uses independent administration requests; it does
        not select this customer in the storefront or change their cart.
      </p>
    </section>
  );
}
