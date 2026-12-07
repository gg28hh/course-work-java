import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError } from '../api/apiClient';
import { getOrder, updateOrderStatus } from '../api/orderApi';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import OrderItem from '../components/order/OrderItem';
import OrderStatus from '../components/order/OrderStatus';
import useUser from '../hooks/useUser';
import { formatDate } from '../utils/formatDate';
import { formatPrice } from '../utils/formatPrice';

const MAX_BACKEND_INTEGER = 2_147_483_647;
const CANCELLABLE_STATUSES = new Set(['PENDING', 'CONFIRMED']);

export default function OrderDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { selectedUserId, selectedUser, selectionVersion } = useUser();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const requestId = useRef(0);
  const activeSelection = useRef({ userId: selectedUserId, version: selectionVersion });
  activeSelection.current = { userId: selectedUserId, version: selectionVersion };

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    const controller = new AbortController();
    const orderId = Number(id);
    setOrder(null);
    setError(null);
    setActionError(null);
    setNotFound(false);
    setCancelled(false);

    if (selectedUserId === null) {
      setLoading(false);
      return () => controller.abort();
    }
    if (
      !Number.isSafeInteger(orderId) ||
      orderId <= 0 ||
      orderId > MAX_BACKEND_INTEGER
    ) {
      setLoading(false);
      setNotFound(true);
      return () => controller.abort();
    }

    setLoading(true);
    getOrder(orderId, { signal: controller.signal })
      .then((result) => {
        if (
          controller.signal.aborted ||
          currentRequestId !== requestId.current
        ) {
          return;
        }
        if (
          !result ||
          Number(result.id) !== orderId ||
          Number(result.userId) !== selectedUserId
        ) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        setOrder(result);
        setLoading(false);
      })
      .catch((requestError) => {
        if (
          controller.signal.aborted ||
          currentRequestId !== requestId.current ||
          requestError?.kind === 'aborted'
        ) {
          return;
        }
        if (requestError instanceof ApiError && requestError.status === 404) {
          setNotFound(true);
        } else {
          setError(requestError);
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, [id, selectedUserId, selectionVersion]);

  async function cancelOrder() {
    if (
      cancelling ||
      !order ||
      !CANCELLABLE_STATUSES.has(order.status) ||
      !window.confirm(`Cancel order #${order.id}?`)
    ) {
      return;
    }

    const submittedSelection = activeSelection.current;
    setCancelling(true);
    setActionError(null);
    try {
      const updatedOrder = await updateOrderStatus(order.id, 'CANCELLED');
      const current = activeSelection.current;
      if (
        current.userId !== submittedSelection.userId ||
        current.version !== submittedSelection.version
      ) {
        return;
      }
      if (
        !updatedOrder ||
        Number(updatedOrder.id) !== order.id ||
        Number(updatedOrder.userId) !== submittedSelection.userId
      ) {
        throw new Error('The cancellation response could not be confirmed.');
      }
      setOrder(updatedOrder);
      setCancelled(true);
    } catch (requestError) {
      const current = activeSelection.current;
      if (
        current.userId === submittedSelection.userId &&
        current.version === submittedSelection.version
      ) {
        setActionError(requestError);
      }
    } finally {
      setCancelling(false);
    }
  }

  if (selectedUserId === null) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Order</p>
        <h1>ORDER DETAILS</h1>
        <EmptyState title="Choose a demo user first">
          Order details are shown only for the currently selected demonstration user.
        </EmptyState>
        <Link className="button" to="/profile">Choose a user</Link>
      </section>
    );
  }

  if (loading) {
    return <LoadingState label="Loading order details…" />;
  }
  if (notFound) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Order</p>
        <h1>ORDER DETAILS</h1>
        <EmptyState title="This order is not available">
          It may not exist or may not belong to the selected demo user.
        </EmptyState>
        <Link className="text-link" to="/orders">Back to your orders</Link>
      </section>
    );
  }
  if (error) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Order</p>
        <h1>ORDER DETAILS</h1>
        <ErrorState error={error} />
        <Link className="text-link" to="/orders">Back to your orders</Link>
      </section>
    );
  }
  if (!order) return null;

  const placedFromCheckout =
    location.state?.checkoutSuccess === true &&
    Number(location.state.orderId) === Number(order.id);

  return (
    <section className="store-page page-gutter order-detail-page">
      <div className="store-page__heading">
        <div>
          <p className="eyebrow">{placedFromCheckout ? 'Thank you' : 'Your account'}</p>
          <h1>{placedFromCheckout ? 'ORDER PLACED' : 'ORDER DETAILS'}</h1>
        </div>
        <OrderStatus status={order.status} />
      </div>

      {placedFromCheckout ? (
        <p className="order-detail-page__confirmation" role="status">
          Your order was received by the store.
        </p>
      ) : null}
      {cancelled ? (
        <p className="order-detail-page__confirmation" role="status">
          Order cancelled. The store handled the inventory update.
        </p>
      ) : null}
      {actionError ? (
        <p className="order-detail-page__error" role="alert">
          {actionError.message}
        </p>
      ) : null}

      <div className="order-detail-page__layout">
        <div>
          <dl className="order-detail-page__metadata">
            <div>
              <dt>Order</dt>
              <dd>#{order.id}</dd>
            </div>
            <div>
              <dt>Placed</dt>
              <dd>{formatDate(order.createdAt)}</dd>
            </div>
            <div>
              <dt>Customer</dt>
              <dd>
                {selectedUser
                  ? `${selectedUser.firstName} ${selectedUser.lastName}`
                  : `Demo user #${order.userId}`}
              </dd>
            </div>
          </dl>

          <section aria-labelledby="order-items-heading">
            <p className="eyebrow">Recorded at checkout</p>
            <h2 id="order-items-heading">Purchased items</h2>
            <ul className="order-items order-detail-page__items">
              {(order.items || []).map((item) => (
                <OrderItem item={item} key={item.id} />
              ))}
            </ul>
          </section>
        </div>

        <aside aria-labelledby="order-total-heading" className="order-summary">
          <p className="eyebrow">Order summary</p>
          <h2 id="order-total-heading">#{order.id}</h2>
          <dl>
            <div>
              <dt>Status</dt>
              <dd><OrderStatus status={order.status} /></dd>
            </div>
            <div className="order-summary__total">
              <dt>Total</dt>
              <dd>{formatPrice(order.totalPrice)}</dd>
            </div>
          </dl>
          {CANCELLABLE_STATUSES.has(order.status) ? (
            <button
              className="text-button order-detail-page__cancel"
              disabled={cancelling}
              onClick={cancelOrder}
              type="button"
            >
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </button>
          ) : null}
        </aside>
      </div>

      <div className="order-detail-page__links">
        <Link className="text-link" to="/orders">View all orders</Link>
        <Link className="text-link" to="/products">Continue shopping</Link>
      </div>
    </section>
  );
}
