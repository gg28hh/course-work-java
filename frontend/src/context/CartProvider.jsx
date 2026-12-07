import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError } from '../api/apiClient';
import {
  addCartItem,
  clearCart as clearCartRequest,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../api/cartApi';
import { checkout as checkoutRequest } from '../api/orderApi';
import useUser from '../hooks/useUser';
import CartContext from './cartContext';

const MAX_BACKEND_INTEGER = 2_147_483_647;

function createEmptyCart(userId) {
  return { id: null, userId, items: [], totalPrice: 0 };
}

function normalizeCart(cart, userId) {
  if (!cart || typeof cart !== 'object' || !Array.isArray(cart.items)) {
    throw new Error('The cart response had an unexpected format.');
  }
  if (
    cart.userId !== undefined &&
    cart.userId !== null &&
    Number(cart.userId) !== userId
  ) {
    throw new Error('The cart response did not match the selected user.');
  }
  if (
    cart.totalPrice === undefined ||
    cart.totalPrice === null ||
    !Number.isFinite(Number(cart.totalPrice))
  ) {
    throw new Error('The cart response did not contain a valid total.');
  }
  return { ...cart, userId, items: cart.items };
}

function isMissingCart(error) {
  return (
    error instanceof ApiError &&
    error.status === 404 &&
    error.message === 'The request failed with status 404.'
  );
}

function validUserId(userId) {
  return (
    Number.isSafeInteger(userId) &&
    userId > 0 &&
    userId <= MAX_BACKEND_INTEGER
  );
}

function validOrder(order, userId) {
  const orderId = Number(order?.id);
  return (
    Number.isSafeInteger(orderId) &&
    orderId > 0 &&
    orderId <= MAX_BACKEND_INTEGER &&
    Array.isArray(order?.items) &&
    Number(order?.userId) === userId
  );
}

export function CartProvider({ children }) {
  const { selectedUserId, selectionVersion } = useUser();
  const selectionRef = useRef({ userId: selectedUserId, version: selectionVersion });
  selectionRef.current = { userId: selectedUserId, version: selectionVersion };

  const mutationQueues = useRef(new Map());
  const pendingCountsRef = useRef(new Map());
  const dirtyUsers = useRef(new Set());
  const readRequestId = useRef(0);
  const [pendingCounts, setPendingCounts] = useState({});
  const [cartState, setCartState] = useState({
    userId: null,
    version: null,
    cart: null,
    loading: false,
    error: null,
  });

  const refreshCart = useCallback(async ({ signal } = {}) => {
    const { userId, version } = selectionRef.current;
    if (!validUserId(userId)) {
      return createEmptyCart(null);
    }

    const requestId = ++readRequestId.current;
    setCartState((previous) => ({
      userId,
      version,
      cart:
        previous.userId === userId && previous.version === version
          ? previous.cart
          : null,
      loading: true,
      error: null,
    }));

    try {
      const pendingMutation = mutationQueues.current.get(userId);
      if (pendingMutation) {
        await pendingMutation;
      }
      if (signal?.aborted) {
        throw new ApiError('The request was cancelled.', { kind: 'aborted' });
      }

      let cart;
      try {
        cart = normalizeCart(await getCart(userId, { signal }), userId);
      } catch (error) {
        if (!isMissingCart(error)) {
          throw error;
        }
        cart = createEmptyCart(userId);
      }

      const active = selectionRef.current;
      if (
        requestId === readRequestId.current &&
        active.userId === userId &&
        active.version === version &&
        !signal?.aborted
      ) {
        setCartState({
          userId,
          version,
          cart,
          loading: false,
          error: null,
        });
      }
      return cart;
    } catch (error) {
      const active = selectionRef.current;
      if (
        requestId === readRequestId.current &&
        active.userId === userId &&
        active.version === version &&
        error?.kind !== 'aborted'
      ) {
        setCartState({
          userId,
          version,
          cart: null,
          loading: false,
          error,
        });
      }
      throw error;
    } finally {
      const active = selectionRef.current;
      if (
        requestId === readRequestId.current &&
        active.userId === userId &&
        active.version === version &&
        signal?.aborted
      ) {
        setCartState((previous) => ({ ...previous, loading: false }));
      }
    }
  }, []);

  useEffect(() => {
    if (!validUserId(selectedUserId)) {
      readRequestId.current += 1;
      setCartState({
        userId: null,
        version: selectionVersion,
        cart: null,
        loading: false,
        error: null,
      });
      return undefined;
    }

    const controller = new AbortController();
    refreshCart({ signal: controller.signal }).catch(() => {});
    return () => controller.abort();
  }, [selectedUserId, selectionVersion, refreshCart]);

  const serializeMutation = useCallback(
    async (userId, operation) => {
      const previous = mutationQueues.current.get(userId) || Promise.resolve();
      const current = previous.catch(() => {}).then(operation);
      const tail = current.then(
        () => undefined,
        () => undefined,
      );
      mutationQueues.current.set(userId, tail);
      pendingCountsRef.current.set(
        userId,
        (pendingCountsRef.current.get(userId) || 0) + 1,
      );
      setPendingCounts((currentCounts) => ({
        ...currentCounts,
        [userId]: pendingCountsRef.current.get(userId),
      }));

      try {
        return await current;
      } finally {
        const remaining = Math.max(
          0,
          (pendingCountsRef.current.get(userId) || 1) - 1,
        );
        if (remaining === 0) {
          pendingCountsRef.current.delete(userId);
        } else {
          pendingCountsRef.current.set(userId, remaining);
        }
        setPendingCounts((currentCounts) => {
          const next = { ...currentCounts };
          if (remaining === 0) {
            delete next[userId];
          } else {
            next[userId] = remaining;
          }
          return next;
        });
        if (mutationQueues.current.get(userId) === tail) {
          mutationQueues.current.delete(userId);
          if (dirtyUsers.current.delete(userId) && selectionRef.current.userId === userId) {
            refreshCart().catch(() => {});
          }
        }
      }
    },
    [refreshCart],
  );

  const runCartMutation = useCallback(
    async (request, { signal } = {}) => {
      const { userId } = selectionRef.current;
      if (!validUserId(userId)) {
        throw new Error('Select a valid demonstration user before changing the cart.');
      }

      return serializeMutation(userId, async () => {
        try {
          const cart = normalizeCart(await request(userId, signal), userId);
          const active = selectionRef.current;
          if (active.userId === userId) {
            setCartState({
              userId,
              version: active.version,
              cart,
              loading: false,
              error: null,
            });
          }
          return cart;
        } catch (error) {
          if (error?.kind === 'aborted') {
            dirtyUsers.current.add(userId);
          }
          throw error;
        }
      });
    },
    [serializeMutation],
  );

  const addProduct = useCallback(
    (productId, quantity = 1, options) => {
      if (
        !Number.isSafeInteger(productId) ||
        productId <= 0 ||
        productId > MAX_BACKEND_INTEGER ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > MAX_BACKEND_INTEGER
      ) {
        return Promise.reject(new Error('Choose a valid product and quantity.'));
      }
      return runCartMutation(
        (activeUserId, signal) =>
          addCartItem(
            { userId: activeUserId, productId, quantity },
            { signal },
          ),
        options,
      );
    },
    [runCartMutation],
  );

  const updateQuantity = useCallback(
    (productId, quantity) => {
      if (
        !Number.isSafeInteger(productId) ||
        productId <= 0 ||
        productId > MAX_BACKEND_INTEGER ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > MAX_BACKEND_INTEGER
      ) {
        return Promise.reject(new Error('Quantity must be a positive whole number.'));
      }
      return runCartMutation((activeUserId) =>
        updateCartItem({ userId: activeUserId, productId, quantity }),
      );
    },
    [runCartMutation],
  );

  const removeProduct = useCallback(
    (productId) => {
      if (
        !Number.isSafeInteger(productId) ||
        productId <= 0 ||
        productId > MAX_BACKEND_INTEGER
      ) {
        return Promise.reject(new Error('Choose a valid product.'));
      }
      return runCartMutation((userId) => removeCartItem({ userId, productId }));
    },
    [runCartMutation],
  );

  const clearCart = useCallback(
    () => runCartMutation((userId) => clearCartRequest(userId)),
    [runCartMutation],
  );

  const placeOrder = useCallback(async () => {
    const userId = selectionRef.current.userId;
    if (!validUserId(userId)) {
      throw new Error('Select a valid demonstration user before checkout.');
    }

    return serializeMutation(userId, async () => {
      const order = await checkoutRequest(userId);
      if (!validOrder(order, userId)) {
        throw new ApiError(
          'The checkout response could not be confirmed. Check order history before trying again.',
          { kind: 'unknown' },
        );
      }
      const active = selectionRef.current;
      if (active.userId === userId) {
        setCartState({
          userId,
          version: active.version,
          cart: createEmptyCart(userId),
          loading: false,
          error: null,
        });
      }
      return order;
    });
  }, [serializeMutation]);

  const matchesCurrentUser =
    selectedUserId !== null &&
    cartState.userId === selectedUserId &&
    cartState.version === selectionVersion;
  const cart = matchesCurrentUser
    ? cartState.cart || createEmptyCart(selectedUserId)
    : createEmptyCart(selectedUserId);
  const items = cart.items;
  const totalQuantity = items.reduce(
    (total, item) => total + (Number.isSafeInteger(Number(item.quantity)) ? Number(item.quantity) : 0),
    0,
  );
  const value = useMemo(
    () => ({
      cart,
      items,
      totalQuantity,
      loading:
        selectedUserId !== null &&
        (!matchesCurrentUser || cartState.loading),
      mutationPending:
        selectedUserId !== null && (pendingCounts[selectedUserId] || 0) > 0,
      error: matchesCurrentUser ? cartState.error : null,
      refreshCart,
      addProduct,
      updateQuantity,
      removeProduct,
      clearCart,
      placeOrder,
    }),
    [
      cart,
      items,
      totalQuantity,
      selectedUserId,
      matchesCurrentUser,
      cartState.loading,
      cartState.error,
      pendingCounts,
      refreshCart,
      addProduct,
      updateQuantity,
      removeProduct,
      clearCart,
      placeOrder,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
