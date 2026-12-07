import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { addCartItem, getCart } from '../api/cartApi';
import { getUser, getUsers } from '../api/userApi';
import useCart from '../hooks/useCart';
import useUser from '../hooks/useUser';
import TestProviders from './TestProviders';

vi.mock('../api/cartApi', () => ({
  addCartItem: vi.fn(),
  clearCart: vi.fn(),
  getCart: vi.fn(),
  removeCartItem: vi.fn(),
  updateCartItem: vi.fn(),
}));

vi.mock('../api/orderApi', () => ({
  checkout: vi.fn(),
}));

vi.mock('../api/userApi', () => ({
  getUser: vi.fn(),
  getUsers: vi.fn(),
}));

function cart(userId, items = []) {
  return {
    id: userId,
    userId,
    items,
    totalPrice: items.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0,
    ),
  };
}

function CartProbe() {
  const { selectedUserId, selectUser } = useUser();
  const { cart: currentCart, totalQuantity, loading, addProduct, mutationPending } =
    useCart();

  return (
    <div>
      <output data-testid="cart-state">
        {selectedUserId ?? 'none'}:{totalQuantity}:{loading ? 'loading' : 'ready'}
      </output>
      <output data-testid="cart-total">{currentCart.totalPrice}</output>
      <output data-testid="mutation-state">{mutationPending ? 'pending' : 'idle'}</output>
      <button onClick={() => selectUser(2)} type="button">Select user two</button>
      <button onClick={() => addProduct(5, 1)} type="button">Add first</button>
      <button onClick={() => addProduct(6, 1)} type="button">Add second</button>
    </div>
  );
}

function renderCartProbe(savedUserId = null) {
  if (savedUserId !== null) {
    window.localStorage.setItem('common-goods-demo-user-id', String(savedUserId));
  }
  return render(
    <TestProviders>
      <CartProbe />
    </TestProviders>,
  );
}

describe('shared cart state', () => {
  beforeEach(() => {
    getUsers.mockResolvedValue([
      { id: 1, firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' },
      { id: 2, firstName: 'Grace', lastName: 'Hopper', email: 'grace@example.com' },
    ]);
    getUser.mockImplementation(async (id) => ({
      id,
      firstName: id === 1 ? 'Ada' : 'Grace',
      lastName: id === 1 ? 'Lovelace' : 'Hopper',
      email: id === 1 ? 'ada@example.com' : 'grace@example.com',
    }));
    getCart.mockResolvedValue(cart(1));
    addCartItem.mockResolvedValue(cart(1));
  });

  it('does not request a cart before a valid user is selected', async () => {
    renderCartProbe();

    await waitFor(() => {
      expect(screen.getByTestId('cart-state')).toHaveTextContent('none:0:ready');
    });
    expect(getCart).not.toHaveBeenCalled();
  });

  it('treats a bare missing-cart response for a validated user as an empty cart', async () => {
    getCart.mockRejectedValue(
      new ApiError('The request failed with status 404.', {
        kind: 'http',
        status: 404,
      }),
    );
    renderCartProbe(1);

    await waitFor(() => {
      expect(screen.getByTestId('cart-state')).toHaveTextContent('1:0:ready');
    });
    expect(screen.getByTestId('cart-total')).toHaveTextContent('0');
  });

  it('hides a previous cart immediately and ignores its late response after switching users', async () => {
    let resolveFirstCart;
    let resolveSecondCart;
    getCart.mockImplementation((userId) => new Promise((resolve) => {
      if (userId === 1) resolveFirstCart = resolve;
      else resolveSecondCart = resolve;
    }));
    renderCartProbe(1);

    await waitFor(() => expect(resolveFirstCart).toBeTypeOf('function'));
    fireEvent.click(screen.getByRole('button', { name: 'Select user two' }));
    await waitFor(() => expect(getCart).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    ));
    expect(screen.getByTestId('cart-state')).toHaveTextContent('2:0:loading');

    await act(async () => {
      resolveSecondCart(cart(2, [
        { productId: 6, quantity: 3, unitPrice: 4, subtotal: 12 },
      ]));
    });
    expect(await screen.findByTestId('cart-state')).toHaveTextContent('2:3:ready');

    await act(async () => {
      resolveFirstCart(cart(1, [
        { productId: 5, quantity: 9, unitPrice: 8, subtotal: 72 },
      ]));
    });
    expect(screen.getByTestId('cart-state')).toHaveTextContent('2:3:ready');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('12');
  });

  it('serializes overlapping cart mutations and applies confirmed server carts in order', async () => {
    let resolveFirstMutation;
    let resolveSecondMutation;
    addCartItem
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolveFirstMutation = resolve;
      }))
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolveSecondMutation = resolve;
      }));
    renderCartProbe(1);

    await screen.findByText('1:0:ready');
    fireEvent.click(screen.getByRole('button', { name: 'Add first' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add second' }));
    await waitFor(() => expect(addCartItem).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('mutation-state')).toHaveTextContent('pending');

    await act(async () => {
      resolveFirstMutation(cart(1, [
        { productId: 5, quantity: 1, unitPrice: 8, subtotal: 8 },
      ]));
    });
    await waitFor(() => expect(addCartItem).toHaveBeenCalledTimes(2));
    await act(async () => {
      resolveSecondMutation(cart(1, [
        { productId: 5, quantity: 1, unitPrice: 8, subtotal: 8 },
        { productId: 6, quantity: 1, unitPrice: 4, subtotal: 4 },
      ]));
    });

    expect(await screen.findByTestId('cart-state')).toHaveTextContent('1:2:ready');
    expect(screen.getByTestId('cart-total')).toHaveTextContent('12');
    expect(screen.getByTestId('mutation-state')).toHaveTextContent('idle');
  });
});
