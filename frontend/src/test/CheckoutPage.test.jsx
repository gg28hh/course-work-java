import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { clearCart, getCart } from '../api/cartApi';
import { checkout } from '../api/orderApi';
import { getUser, getUsers } from '../api/userApi';
import CheckoutPage from '../pages/CheckoutPage';
import { demoOrder, demoUser, makeCart, mugCartItem } from './fixtures';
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
  getOrder: vi.fn(),
  getOrders: vi.fn(),
  updateOrderStatus: vi.fn(),
}));

vi.mock('../api/userApi', () => ({
  getUser: vi.fn(),
  getUsers: vi.fn(),
}));

function OrderTarget() {
  const { id } = useParams();
  return <h1 data-testid="order-target">Order {id}</h1>;
}

function renderCheckout({ savedUserId = demoUser.id, cartItems = [mugCartItem] } = {}) {
  if (savedUserId !== null) {
    window.localStorage.setItem('common-goods-demo-user-id', String(savedUserId));
  }
  getCart.mockResolvedValue(makeCart(demoUser.id, cartItems));
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <TestProviders>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:id" element={<OrderTarget />} />
        </Routes>
      </TestProviders>
    </MemoryRouter>,
  );
}

describe('checkout page', () => {
  beforeEach(() => {
    getUser.mockResolvedValue(demoUser);
    getUsers.mockResolvedValue([demoUser]);
    checkout.mockResolvedValue(demoOrder);
  });

  it('shows the selected customer and current backend cart before explicit checkout', async () => {
    renderCheckout();

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeInTheDocument();
    expect(screen.getByText('ada@example.com')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Items in your bag' })).toBeInTheDocument();
    expect(screen.getByText('Everyday Mug')).toBeInTheDocument();
    expect(screen.getByText(/checks stock again/)).toBeInTheDocument();
    expect(checkout).not.toHaveBeenCalled();
  });

  it('places one order, navigates using its returned ID, and does not clear cart separately', async () => {
    renderCheckout();
    await screen.findByRole('heading', { name: 'Ada Lovelace' });

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByTestId('order-target')).toHaveTextContent('Order 34');
    expect(checkout).toHaveBeenCalledTimes(1);
    expect(checkout).toHaveBeenCalledWith(demoUser.id);
    expect(clearCart).not.toHaveBeenCalled();
  });

  it('prevents a second checkout submission while the first is pending', async () => {
    let resolveCheckout;
    checkout.mockReturnValueOnce(new Promise((resolve) => {
      resolveCheckout = resolve;
    }));
    renderCheckout();
    await screen.findByRole('heading', { name: 'Ada Lovelace' });

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
    fireEvent.click(screen.getByRole('button', { name: 'Placing order…' }));
    await waitFor(() => expect(checkout).toHaveBeenCalledTimes(1));

    await act(async () => resolveCheckout(demoOrder));
    expect(await screen.findByTestId('order-target')).toHaveTextContent('Order 34');
  });

  it('does not retry checkout automatically or enable immediate retry after unknown outcome', async () => {
    checkout.mockRejectedValue(
      new ApiError('Unable to reach the store. Check your connection and try again.', {
        kind: 'network',
      }),
    );
    renderCheckout();
    await screen.findByRole('heading', { name: 'Ada Lovelace' });

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The order result could not be confirmed.',
    );
    expect(screen.getByRole('link', { name: 'Check order history' })).toHaveAttribute(
      'href',
      '/orders',
    );
    expect(screen.getByRole('button', { name: 'Place order' })).toBeDisabled();
    expect(checkout).toHaveBeenCalledTimes(1);
  });

  it('refreshes the bag after an inventory or conflict rejection', async () => {
    checkout.mockRejectedValue(
      new ApiError('Insufficient stock for product.', { kind: 'http', status: 409 }),
    );
    renderCheckout();
    await screen.findByRole('heading', { name: 'Ada Lovelace' });
    const callsBeforeCheckout = getCart.mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Insufficient stock for product.');
    await waitFor(() => {
      expect(getCart.mock.calls.length).toBeGreaterThan(callsBeforeCheckout);
    });
  });

  it('requires a selected user and a non-empty cart', async () => {
    const noUser = renderCheckout({ savedUserId: null });
    expect(screen.getByRole('heading', { name: 'Choose a demo user first' }))
      .toBeInTheDocument();
    expect(checkout).not.toHaveBeenCalled();
    noUser.unmount();

    renderCheckout({ cartItems: [] });
    expect(await screen.findByRole('heading', { name: 'There is nothing in your bag to check out' }))
      .toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Place order' })).not.toBeInTheDocument();
  });
});
