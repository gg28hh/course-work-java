import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../../api/apiClient';
import { getOrder, updateOrderStatus } from '../../api/orderApi';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import OrderItem from '../../components/order/OrderItem';
import OrderStatus from '../../components/order/OrderStatus';
import { formatDate } from '../../utils/formatDate';
import { formatPrice } from '../../utils/formatPrice';
import {
  getNextOrderStatuses,
  getOrderStatusActionLabel,
} from '../../utils/orderStatusTransitions';

const MAX_INTEGER = 2_147_483_647;

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INTEGER ? id : null;
}

export default function AdminOrderDetailsPage() {
  const { id: rawId } = useParams();
  const orderId = parseId(rawId);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [reloadNumber, setReloadNumber] = useState(0);

  useEffect(() => {
    if (orderId === null) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    getOrder(orderId, { signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        if (Number(result?.id) !== orderId || !Array.isArray(result?.items)) {
          throw new Error('The order response could not be verified.');
        }
        setOrder(result);
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active || controller.signal.aborted || requestError?.kind === 'aborted') return;
        setError(requestError);
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [orderId, reloadNumber]);

  async function changeStatus(status) {
    if (updating || !order || !getNextOrderStatuses(order.status).includes(status)) return;
    if (
      status === 'CANCELLED' &&
      !window.confirm(
        `Cancel order #${order.id}? The backend will restore its recorded stock quantities.`,
      )
    ) {
      return;
    }

    setUpdating(true);
    setActionError('');
    try {
      const updated = await updateOrderStatus(order.id, status);
      if (Number(updated?.id) !== order.id || updated.status !== status) {
        throw new Error('The order status response could not be verified.');
      }
      setOrder(updated);
    } catch (requestError) {
      if (requestError?.kind === 'aborted') return;
      const uncertain =
        requestError?.kind === 'network' ||
        requestError?.status === 400 ||
        requestError?.status === 404;
      setActionError(
        uncertain
          ? `${requestError.message || 'The status change could not be confirmed.'} Refresh the order before trying another change.`
          : requestError.message || 'The order status could not be updated.',
      );
      if (requestError instanceof ApiError && [400, 404].includes(requestError.status)) {
        setReloadNumber((value) => value + 1);
      }
    } finally {
      setUpdating(false);
    }
  }

  if (orderId === null) {
    return (
      <section className="admin-page">
        <h1>ORDER DETAILS</h1>
        <p className="admin-feedback admin-feedback--error" role="alert">
          Enter a positive order ID within the backend integer range.
        </p>
        <Link className="text-link" to="/admin/orders">Back to orders</Link>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="admin-page">
        <h1>ORDER #{orderId}</h1>
        <LoadingState label="Loading order details…" />
      </section>
    );
  }

  if (error) {
    return (
      <section className="admin-page">
        <h1>ORDER #{orderId}</h1>
        {error instanceof ApiError && error.status === 404 ? (
          <EmptyState title="Order not found">No order with this ID is available.</EmptyState>
        ) : (
          <ErrorState error={error} onRetry={() => setReloadNumber((value) => value + 1)} />
        )}
        <Link className="text-link" to="/admin/orders">Back to customer orders</Link>
      </section>
    );
  }

  if (!order) return null;

  const nextStatuses = getNextOrderStatuses(order.status);

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">Historical order record</p>
          <h1>ORDER #{order.id}</h1>
        </div>
        <OrderStatus status={order.status} />
      </header>

      {actionError ? (
        <div className="admin-feedback admin-feedback--error" role="alert">
          <p>{actionError}</p>
          <button
            className="text-button"
            disabled={loading}
            onClick={() => setReloadNumber((value) => value + 1)}
            type="button"
          >
            Refresh order
          </button>
        </div>
      ) : null}

      <dl className="admin-detail-strip">
        <div><dt>Order</dt><dd>#{order.id}</dd></div>
        <div>
          <dt>Customer</dt>
          <dd><Link className="text-link" to={`/admin/customers/${order.userId}`}>Customer #{order.userId}</Link></dd>
        </div>
        <div><dt>Placed</dt><dd>{formatDate(order.createdAt)}</dd></div>
        <div><dt>Status</dt><dd><OrderStatus status={order.status} /></dd></div>
      </dl>

      <section aria-labelledby="admin-order-items" className="admin-section">
        <div className="admin-section__heading">
          <div>
            <p className="eyebrow">Recorded at checkout</p>
            <h2 id="admin-order-items">Purchased items</h2>
          </div>
          <p>Names and prices are historical order snapshots.</p>
        </div>
        <ul className="order-items">
          {(order.items || []).map((item) => (
            <OrderItem item={item} key={item.id} />
          ))}
        </ul>
      </section>

      <aside aria-labelledby="admin-order-summary" className="admin-order-summary">
        <p className="eyebrow">Order total</p>
        <h2 id="admin-order-summary">{formatPrice(order.totalPrice)}</h2>
        {nextStatuses.length > 0 ? (
          <div className="admin-status-actions">
            <p>Allowed next actions</p>
            {nextStatuses.map((status) => (
              <button
                className={status === 'CANCELLED' ? 'text-button admin-status-actions__cancel' : 'button'}
                disabled={updating}
                key={status}
                onClick={() => changeStatus(status)}
                type="button"
              >
                {updating ? 'Updating…' : getOrderStatusActionLabel(status)}
              </button>
            ))}
          </div>
        ) : (
          <p className="admin-note">This is a terminal order status; no further changes are permitted.</p>
        )}
      </aside>

      <p className="admin-note">
        Valid transitions are PENDING → CONFIRMED or CANCELLED, CONFIRMED →
        SHIPPED or CANCELLED, and SHIPPED → DELIVERED. Cancellation stock
        restoration is performed only by the backend.
      </p>
    </section>
  );
}
