import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { getOrder, getOrders, updateOrderStatus } from '../api/orderApi';
import { getUser, getUsers } from '../api/userApi';
import useUser from '../hooks/useUser';
import OrderDetailsPage from '../pages/OrderDetailsPage';
import OrdersPage from '../pages/OrdersPage';
import { demoOrder, demoUser } from './fixtures';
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

function UserSwitch() {
  const { selectUser } = useUser();
  return (
    <button onClick={() => selectUser(8)} type="button">
      Switch order user
    </button>
  );
}

function renderOrders(path = '/orders', savedUserId = demoUser.id, withUserSwitch = false) {
  if (savedUserId !== null) {
    window.localStorage.setItem('common-goods-demo-user-id', String(savedUserId));
  }
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TestProviders>
        {withUserSwitch ? <UserSwitch /> : null}
        <Routes>
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailsPage />} />
        </Routes>
      </TestProviders>
    </MemoryRouter>,
  );
}

describe('orders and order details', () => {
  beforeEach(() => {
    getUser.mockImplementation(async (id) => ({
      ...demoUser,
      id,
      firstName: id === 8 ? 'Grace' : demoUser.firstName,
      lastName: id === 8 ? 'Hopper' : demoUser.lastName,
    }));
    getUsers.mockResolvedValue([demoUser, { ...demoUser, id: 8, firstName: 'Grace' }]);
    getOrders.mockResolvedValue([demoOrder]);
    getOrder.mockResolvedValue(demoOrder);
    updateOrderStatus.mockResolvedValue({ ...demoOrder, status: 'CANCELLED' });
  });

  it('loads persisted orders for the selected user with actual totals and statuses', async () => {
    renderOrders();

    expect(await screen.findByText('#34')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'YOUR ORDERS' })).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getAllByText('25.00').length).toBeGreaterThan(0);
    expect(getOrders).toHaveBeenCalledWith(
      demoUser.id,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(screen.getByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      '/orders/34',
    );
  });

  it('shows an honest empty history for a user with no orders', async () => {
    getOrders.mockResolvedValue([]);
    renderOrders();

    expect(await screen.findByRole('heading', { name: 'No orders yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse products' })).toHaveAttribute(
      'href',
      '/products',
    );
  });

  it('displays historical order snapshots and shows transient checkout confirmation only when routed from checkout', async () => {
    renderOrders('/orders/34');

    expect(await screen.findByText('Everyday Mug')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ORDER DETAILS' })).toBeInTheDocument();
    expect(screen.getByText('2 × 12.50')).toBeInTheDocument();
    expect(screen.getAllByText('25.00').length).toBeGreaterThan(0);
    expect(screen.queryByText('Your order was received by the store.')).not.toBeInTheDocument();
    expect(getOrder).toHaveBeenCalledWith(
      34,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('rejects invalid IDs and hides details for an order owned by another user', async () => {
    const invalid = renderOrders('/orders/2147483648');
    expect(await screen.findByRole('heading', { name: 'This order is not available' }))
      .toBeInTheDocument();
    expect(getOrder).not.toHaveBeenCalled();
    invalid.unmount();

    getOrder.mockResolvedValue({ ...demoOrder, userId: 8 });
    renderOrders('/orders/34');
    expect(await screen.findByRole('heading', { name: 'This order is not available' }))
      .toBeInTheDocument();
    expect(screen.queryByText('Everyday Mug')).not.toBeInTheDocument();
  });

  it('renders only the backend-permitted pending and confirmed cancellation actions', async () => {
    const { unmount } = renderOrders('/orders/34');
    expect(await screen.findByRole('button', { name: 'Cancel order' })).toBeInTheDocument();
    unmount();

    getOrder.mockResolvedValue({ ...demoOrder, status: 'CONFIRMED' });
    const confirmed = renderOrders('/orders/34');
    expect(await screen.findByRole('button', { name: 'Cancel order' })).toBeInTheDocument();
    confirmed.unmount();

    const labels = {
      SHIPPED: 'Shipped',
      DELIVERED: 'Delivered',
      CANCELLED: 'Cancelled',
    };
    for (const status of Object.keys(labels)) {
      getOrder.mockResolvedValue({ ...demoOrder, status });
      const view = renderOrders('/orders/34');
      await screen.findAllByText(labels[status]);
      expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
      view.unmount();
    }
  });

  it('confirms cancellation and uses the returned order status', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    renderOrders('/orders/34');
    await screen.findByRole('button', { name: 'Cancel order' });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));

    expect(await screen.findByText('Order cancelled. The store handled the inventory update.'))
      .toBeInTheDocument();
    expect(screen.getAllByText('Cancelled').length).toBeGreaterThan(0);
    expect(updateOrderStatus).toHaveBeenCalledWith(34, 'CANCELLED');
    expect(screen.queryByRole('button', { name: 'Cancel order' })).not.toBeInTheDocument();
  });

  it('does not send an unconfirmed cancellation and reports a backend rejection', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));
    renderOrders('/orders/34');
    await screen.findByRole('button', { name: 'Cancel order' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    expect(updateOrderStatus).not.toHaveBeenCalled();

    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
    updateOrderStatus.mockRejectedValue(
      new ApiError('Invalid order status transition.', { kind: 'http', status: 400 }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid order status transition.',
    );
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
  });

  it('ignores a late order response after switching to another demo user', async () => {
    let resolveUserSeven;
    let resolveUserEight;
    getOrder.mockImplementation(() => new Promise((resolve) => {
      if (resolveUserSeven) resolveUserEight = resolve;
      else resolveUserSeven = resolve;
    }));
    const view = renderOrders('/orders/34', 7, true);
    await waitFor(() => expect(resolveUserSeven).toBeTypeOf('function'));

    fireEvent.click(screen.getByRole('button', { name: 'Switch order user' }));
    await waitFor(() => expect(resolveUserEight).toBeTypeOf('function'));
    await act(async () => {
      resolveUserEight({
        ...demoOrder,
        userId: 8,
        items: [{ ...demoOrder.items[0], productName: 'User Eight Mug' }],
      });
    });
    expect(await screen.findByText('User Eight Mug')).toBeInTheDocument();

    await act(async () => resolveUserSeven(demoOrder));
    expect(screen.getByText('User Eight Mug')).toBeInTheDocument();
    expect(screen.queryByText('Everyday Mug')).not.toBeInTheDocument();
    view.unmount();
  });
});
