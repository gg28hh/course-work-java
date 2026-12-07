import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getOrders } from '../api/orderApi';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import OrderStatus from '../components/order/OrderStatus';
import useUser from '../hooks/useUser';
import { formatDate } from '../utils/formatDate';
import { formatPrice } from '../utils/formatPrice';

function orderItemCount(order) {
  return (order.items || []).reduce(
    (count, item) => count + (Number.isSafeInteger(Number(item.quantity)) ? Number(item.quantity) : 0),
    0,
  );
}

function sortNewestFirst(orders) {
  return [...orders].sort((first, second) => {
    const firstTime = new Date(first.createdAt).getTime();
    const secondTime = new Date(second.createdAt).getTime();
    if (Number.isNaN(firstTime)) return 1;
    if (Number.isNaN(secondTime)) return -1;
    return secondTime - firstTime;
  });
}

export default function OrdersPage() {
  const { selectedUserId, selectionVersion } = useUser();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryNumber, setRetryNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setOrders([]);
    setError(null);

    if (selectedUserId === null) {
      setLoading(false);
      return () => controller.abort();
    }

    setLoading(true);
    getOrders(selectedUserId, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted || !active) return;
        if (!Array.isArray(result)) {
          throw new Error('The orders response had an unexpected format.');
        }
        setOrders(
          sortNewestFirst(
            result.filter((order) => Number(order.userId) === selectedUserId),
          ),
        );
        setLoading(false);
      })
      .catch((requestError) => {
        if (
          controller.signal.aborted ||
          !active ||
          requestError?.kind === 'aborted'
        ) {
          return;
        }
        setError(requestError);
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedUserId, selectionVersion, retryNumber]);

  if (selectedUserId === null) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Your account</p>
        <h1>YOUR ORDERS</h1>
        <EmptyState title="Choose a demo user to view orders">
          Order history is connected to the selected coursework user, not a secure account.
        </EmptyState>
        <Link className="button" to="/profile">Choose a user</Link>
      </section>
    );
  }

  return (
    <section className="store-page page-gutter orders-page">
      <div className="store-page__heading">
        <div>
          <p className="eyebrow">Your account</p>
          <h1>YOUR ORDERS</h1>
        </div>
      </div>

      {loading ? <LoadingState label="Loading your orders…" /> : null}
      {!loading && error ? (
        <ErrorState
          error={error}
          onRetry={() => setRetryNumber((value) => value + 1)}
        />
      ) : null}
      {!loading && !error && orders.length === 0 ? (
        <div className="orders-page__empty">
          <EmptyState title="No orders yet">
            Completed orders for this demo user will appear here.
          </EmptyState>
          <Link className="button" to="/products">Browse products</Link>
        </div>
      ) : null}
      {!loading && !error && orders.length > 0 ? (
        <div className="orders-table-wrap">
          <table className="orders-table">
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Date</th>
                <th scope="col">Status</th>
                <th scope="col">Items</th>
                <th scope="col">Total</th>
                <th scope="col"><span className="visually-hidden">Details</span></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <th scope="row">#{order.id}</th>
                  <td data-label="Date">{formatDate(order.createdAt)}</td>
                  <td data-label="Status"><OrderStatus status={order.status} /></td>
                  <td data-label="Items">{orderItemCount(order)}</td>
                  <td data-label="Total">{formatPrice(order.totalPrice)}</td>
                  <td data-label="Details">
                    <Link className="text-link" to={`/orders/${order.id}`}>
                      View order
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
