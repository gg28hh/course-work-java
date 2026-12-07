import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/apiClient';
import useCart from '../../hooks/useCart';
import useUser from '../../hooks/useUser';

export default function AddToCartButton({
  productId,
  productName,
  quantity = 1,
  disabled = false,
  className = '',
}) {
  const { selectedUserId, selectionVersion } = useUser();
  const { addProduct, mutationPending } = useCart();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const controllerRef = useRef(null);
  const requestId = useRef(0);
  const currentSelection = useRef({ selectedUserId, selectionVersion });
  currentSelection.current = { selectedUserId, selectionVersion };

  useEffect(() => {
    setPending(false);
    setFeedback(null);
    controllerRef.current?.abort();
    requestId.current += 1;

    return () => {
      controllerRef.current?.abort();
      requestId.current += 1;
    };
  }, [selectedUserId, selectionVersion]);

  async function handleAdd() {
    if (pending || disabled) {
      return;
    }
    if (selectedUserId === null) {
      setFeedback({ kind: 'notice', selectionVersion });
      return;
    }

    const activeRequestId = ++requestId.current;
    const activeSelectionVersion = selectionVersion;
    const controller = new AbortController();
    controllerRef.current = controller;
    setFeedback(null);
    setPending(true);

    try {
      await addProduct(productId, quantity, { signal: controller.signal });
      if (
        activeRequestId === requestId.current &&
        currentSelection.current.selectionVersion === activeSelectionVersion
      ) {
        setFeedback({ kind: 'success', selectionVersion });
      }
    } catch (error) {
      if (
        error?.kind !== 'aborted' &&
        activeRequestId === requestId.current &&
        currentSelection.current.selectionVersion === activeSelectionVersion
      ) {
        setFeedback({
          kind: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'Unable to add this product. Please try again.',
          selectionVersion,
        });
      }
    } finally {
      if (activeRequestId === requestId.current) {
        setPending(false);
        controllerRef.current = null;
      }
    }
  }

  const visibleFeedback =
    feedback?.selectionVersion === selectionVersion ? feedback : null;

  return (
    <div className="cart-action">
      <button
        aria-label={`Add ${productName || 'product'} to cart`}
        className={`button button--secondary ${className}`.trim()}
        disabled={disabled || pending || mutationPending}
        onClick={handleAdd}
        type="button"
      >
        {pending ? 'Adding…' : 'Add to cart'}
      </button>
      {visibleFeedback?.kind === 'notice' ? (
        <p className="cart-action__feedback" role="status">
          Select a demonstration user before adding items.{' '}
          <Link to="/profile">Choose a user</Link>
        </p>
      ) : null}
      {visibleFeedback?.kind === 'success' ? (
        <p className="cart-action__feedback" role="status">
          Added to your cart.
        </p>
      ) : null}
      {visibleFeedback?.kind === 'error' ? (
        <p className="cart-action__feedback cart-action__feedback--error" role="alert">
          {visibleFeedback.message}
        </p>
      ) : null}
    </div>
  );
}
