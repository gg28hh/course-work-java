import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import {
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../api/cartApi';
import { getUser, getUsers } from '../api/userApi';
import CartPage from '../pages/CartPage';
import { demoUser, makeCart, mugCartItem } from './fixtures';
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

function renderCartPage({ savedUserId = demoUser.id, path = '/cart' } = {}) {
  if (savedUserId !== null) {
    window.localStorage.setItem('common-goods-demo-user-id', String(savedUserId));
  }
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TestProviders>
        <Routes>
          <Route path="/cart" element={<CartPage />} />
          <Route path="*" element={<p>Another page</p>} />
        </Routes>
      </TestProviders>
    </MemoryRouter>,
  );
}

describe('shopping cart page', () => {
  beforeEach(() => {
    getUser.mockResolvedValue(demoUser);
    getUsers.mockResolvedValue([demoUser]);
    getCart.mockResolvedValue(makeCart(demoUser.id, [mugCartItem]));
    updateCartItem.mockResolvedValue(
      makeCart(demoUser.id, [{ ...mugCartItem, quantity: 3, subtotal: 37.5 }]),
    );
    removeCartItem.mockResolvedValue(makeCart(demoUser.id));
    clearCart.mockResolvedValue(makeCart(demoUser.id));
  });

  it('renders backend cart rows, totals and sets replacement quantities', async () => {
    renderCartPage();

    expect(await screen.findByRole('heading', { name: 'Everyday Mug' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'YOUR BAG' })).toBeInTheDocument();
    expect(screen.getByText('12.50 each')).toBeInTheDocument();
    expect(screen.getAllByText('25.00').length).toBeGreaterThan(0);
    expect(screen.getByText('2 items')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for Everyday Mug' }));
    await waitFor(() => {
      expect(updateCartItem).toHaveBeenCalledWith(
        { userId: demoUser.id, productId: mugCartItem.productId, quantity: 3 },
      );
    });
    expect((await screen.findAllByText('37.50')).length).toBeGreaterThan(0);
    expect(screen.getByText('3 items')).toBeInTheDocument();
  });

  it('preserves the last confirmed quantity when the backend rejects an update', async () => {
    updateCartItem.mockRejectedValue(
      new ApiError('Insufficient stock for product.', { kind: 'http', status: 400 }),
    );
    renderCartPage();
    await screen.findByRole('heading', { name: 'Everyday Mug' });

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for Everyday Mug' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Insufficient stock for product.');
    expect(screen.getByText('2', { selector: '.quantity-control span' })).toBeInTheDocument();
    expect(screen.getAllByText('25.00').length).toBeGreaterThan(0);
  });

  it('removes a line using its product ID rather than its cart-item ID', async () => {
    renderCartPage();
    await screen.findByRole('heading', { name: 'Everyday Mug' });

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    await screen.findByRole('heading', { name: 'Your bag is empty' });
    expect(removeCartItem).toHaveBeenCalledWith({
      userId: demoUser.id,
      productId: mugCartItem.productId,
    });
  });

  it('clears the backend cart only after confirmation', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));
    renderCartPage();
    await screen.findByRole('heading', { name: 'Everyday Mug' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear bag' }));
    expect(clearCart).not.toHaveBeenCalled();

    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    fireEvent.click(screen.getByRole('button', { name: 'Clear bag' }));

    await screen.findByRole('heading', { name: 'Your bag is empty' });
    expect(clearCart).toHaveBeenCalledWith(demoUser.id);
  });

  it('does not request a cart or offer checkout without a selected user', async () => {
    renderCartPage({ savedUserId: null });

    expect(screen.getByRole('heading', { name: 'Choose a demo user to view a bag' }))
      .toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choose a user' })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(getCart).not.toHaveBeenCalled();
  });
});
