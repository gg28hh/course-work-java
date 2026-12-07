import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CartItem from '../components/cart/CartItem';
import OrderSummary from '../components/cart/OrderSummary';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import useCart from '../hooks/useCart';
import useUser from '../hooks/useUser';

function itemCountLabel(count) {
  return `${count} ${count === 1 ? 'item' : 'items'}`;
}

export default function CartPage() {
  const { selectedUserId, selectionVersion } = useUser();
  const {
    cart,
    items,
    totalQuantity,
    loading,
    mutationPending,
    error,
    refreshCart,
    updateQuantity,
    removeProduct,
    clearCart,
  } = useCart();
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setActionError('');
  }, [selectedUserId, selectionVersion]);

  async function performAction(action) {
    setActionError('');
    try {
      await action();
    } catch (requestError) {
      if (requestError?.kind !== 'aborted') {
        setActionError(requestError.message || 'The cart could not be updated.');
      }
    }
  }

  if (selectedUserId === null) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Your selection</p>
        <h1>YOUR BAG</h1>
        <EmptyState title="Choose a demo user to view a bag">
          Select a demonstration user before shopping. This is not a secure login.
        </EmptyState>
        <Link className="button" to="/profile">Choose a user</Link>
      </section>
    );
  }

  if (loading) {
    return <LoadingState label="Loading your bag…" />;
  }

  if (error) {
    return (
      <section className="store-page page-gutter">
        <p className="eyebrow">Your selection</p>
        <h1>YOUR BAG</h1>
        <ErrorState error={error} onRetry={() => refreshCart().catch(() => {})} />
      </section>
    );
  }

  return (
    <section className="store-page page-gutter cart-page">
      <div className="store-page__heading">
        <div>
          <p className="eyebrow">Your selection</p>
          <h1>YOUR BAG</h1>
        </div>
        <p aria-live="polite" className="cart-page__count">
          {itemCountLabel(totalQuantity)}
        </p>
      </div>

      {actionError ? (
        <p className="cart-page__error" role="alert">{actionError}</p>
      ) : null}

      {items.length === 0 ? (
        <div className="cart-page__empty">
          <EmptyState title="Your bag is empty">
            Find something useful for your everyday.
          </EmptyState>
          <Link className="button" to="/products">Continue shopping</Link>
        </div>
      ) : (
        <>
          <div className="cart-page__layout">
            <div className="cart-page__items">
              <div className="cart-page__item-heading" aria-hidden="true">
                <span>Product</span>
                <span>Quantity</span>
                <span>Subtotal</span>
              </div>
              {items.map((item) => (
                <CartItem
                  disabled={mutationPending}
                  item={item}
                  key={item.productId}
                  onQuantityChange={(productId, quantity) =>
                    performAction(() => updateQuantity(productId, quantity))
                  }
                  onRemove={(productId) =>
                    performAction(() => removeProduct(productId))
                  }
                />
              ))}
              <div className="cart-page__actions">
                <Link className="text-link" to="/products">Continue shopping</Link>
                <button
                  className="text-button"
                  disabled={mutationPending}
                  onClick={() => {
                    if (window.confirm('Clear every item from your bag?')) {
                      performAction(clearCart);
                    }
                  }}
                  type="button"
                >
                  {mutationPending ? 'Updating…' : 'Clear bag'}
                </button>
              </div>
            </div>
            <OrderSummary
              checkoutDisabled={mutationPending}
              totalPrice={cart.totalPrice}
              totalQuantity={totalQuantity}
            />
          </div>
        </>
      )}
    </section>
  );
}
