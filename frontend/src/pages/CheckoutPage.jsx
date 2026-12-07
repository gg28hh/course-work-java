import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/apiClient';
import OrderItem from '../components/order/OrderItem';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import useCart from '../hooks/useCart';
import useUser from '../hooks/useUser';
import { formatPrice } from '../utils/formatPrice';

function unknownOutcome(error) {
  return error?.kind === 'network' || error?.kind === 'unknown';
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const {
    selectedUserId,
    selectedUser,
    selectionVersion,
  } = useUser();
  const {
    cart,
    items,
    totalQuantity,
    loading,
    mutationPending,
    error: cartError,
    refreshCart,
    placeOrder,
  } = useCart();
  const [checkoutError, setCheckoutError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const activeSelection = useRef({ userId: selectedUserId, version: selectionVersion });
  activeSelection.current = { userId: selectedUserId, version: selectionVersion };

  useEffect(() => {
    setCheckoutError(null);
    if (selectedUserId !== null) {
      refreshCart().catch(() => {});
    }
  }, [selectedUserId, selectionVersion, refreshCart]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (
      submitLock.current ||
      selectedUserId === null ||
      loading ||
      items.length === 0 ||
      mutationPending
    ) {
      return;
    }

    submitLock.current = true;
    const submittedSelection = { userId: selectedUserId, version: selectionVersion };
    setSubmitting(true);
    setCheckoutError(null);
    try {
      const order = await placeOrder();
      const current = activeSelection.current;
      if (
        current.userId !== submittedSelection.userId ||
        current.version !== submittedSelection.version
      ) {
        return;
      }
      navigate(`/orders/${order.id}`, {
        state: { checkoutSuccess: true, orderId: order.id },
      });
    } catch (requestError) {
      const current = activeSelection.current;
      if (
        current.userId !== submittedSelection.userId ||
        current.version !== submittedSelection.version
      ) {
        return;
      }
      setCheckoutError(requestError);
      if (
        requestError instanceof ApiError &&
        (requestError.status === 400 || requestError.status === 409)
      ) {
        refreshCart().catch(() => {});
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  if (selectedUserId === null) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Next step</p>
        <h1>CHECKOUT</h1>
        <EmptyState title="Choose a demo user first">
          Checkout is a coursework demonstration and does not process payment.
        </EmptyState>
        <Link className="button" to="/profile">Choose a user</Link>
      </section>
    );
  }

  if (loading) {
    return <LoadingState label="Refreshing your bag for checkout…" />;
  }

  if (cartError) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Next step</p>
        <h1>CHECKOUT</h1>
        <ErrorState error={cartError} onRetry={() => refreshCart().catch(() => {})} />
        <Link className="text-link" to="/cart">Back to your bag</Link>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Next step</p>
        <h1>CHECKOUT</h1>
        {checkoutError ? (
          <p className="checkout-page__error" role="alert">
            {unknownOutcome(checkoutError)
              ? 'The order result could not be confirmed. Do not retry yet; check your order history and refresh your bag.'
              : checkoutError.message}
          </p>
        ) : null}
        <EmptyState title="There is nothing in your bag to check out">
          Add a product before placing an order.
        </EmptyState>
        <Link className="button" to="/products">Continue shopping</Link>
      </section>
    );
  }

  return (
    <section className="store-page page-gutter checkout-page">
      <div className="store-page__heading">
        <div>
          <p className="eyebrow">Next step</p>
          <h1>CHECKOUT</h1>
        </div>
        <Link className="text-link" to="/cart">← Back to your bag</Link>
      </div>

      {checkoutError ? (
        <div className="checkout-page__error" role="alert">
          <p>
            {unknownOutcome(checkoutError)
              ? 'The order result could not be confirmed. Do not retry automatically; check your order history before placing another order.'
              : checkoutError.message}
          </p>
          {unknownOutcome(checkoutError) ? (
            <div className="checkout-page__error-links">
              <Link to="/orders">Check order history</Link>
              <button
                className="text-button"
                onClick={() => refreshCart().catch(() => {})}
                type="button"
              >
                Refresh bag
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="checkout-page__layout">
        <div className="checkout-page__information">
          <section aria-labelledby="checkout-customer-heading">
            <p className="eyebrow">Customer</p>
            <h2 id="checkout-customer-heading">
              {selectedUser
                ? `${selectedUser.firstName} ${selectedUser.lastName}`
                : `Demo user #${selectedUserId}`}
            </h2>
            {selectedUser?.email ? <p>{selectedUser.email}</p> : null}
            <p className="checkout-page__demo-note">
              This demonstration checkout does not collect payment or shipping details.
            </p>
          </section>

          <section aria-labelledby="checkout-items-heading">
            <div className="checkout-page__section-heading">
              <div>
                <p className="eyebrow">Your selection</p>
                <h2 id="checkout-items-heading">Items in your bag</h2>
              </div>
              <p>{totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}</p>
            </div>
            <ul className="order-items">
              {items.map((item) => (
                <OrderItem item={item} key={item.productId} />
              ))}
            </ul>
          </section>
        </div>

        <aside aria-labelledby="checkout-total-heading" className="order-summary">
          <p className="eyebrow">Ready when you are</p>
          <h2 id="checkout-total-heading">Order total</h2>
          <dl>
            <div>
              <dt>Items</dt>
              <dd>{totalQuantity}</dd>
            </div>
            <div className="order-summary__total">
              <dt>Total</dt>
              <dd>{formatPrice(cart.totalPrice)}</dd>
            </div>
          </dl>
          <p className="order-summary__note">
            The store checks stock again and records the final item prices when you place the order.
          </p>
          <form onSubmit={handleSubmit}>
            <button
              className="button order-summary__action"
              disabled={
                submitting ||
                mutationPending ||
                items.length === 0 ||
                unknownOutcome(checkoutError)
              }
              type="submit"
            >
              {submitting ? 'Placing order…' : 'Place order'}
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
