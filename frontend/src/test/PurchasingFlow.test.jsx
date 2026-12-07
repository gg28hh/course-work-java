import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCategories } from '../api/categoryApi';
import { addCartItem, getCart, updateCartItem } from '../api/cartApi';
import { checkout, getOrder, getOrders } from '../api/orderApi';
import { getProducts } from '../api/productApi';
import { createUser, getUsers } from '../api/userApi';
import AppRoutes from '../AppRoutes';
import TestProviders from './TestProviders';

vi.mock('../api/categoryApi', () => ({
  getCategories: vi.fn(),
}));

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

vi.mock('../api/productApi', () => ({
  getProducts: vi.fn(),
}));

vi.mock('../api/userApi', () => ({
  createUser: vi.fn(),
  getUser: vi.fn(),
  getUsers: vi.fn(),
  updateUser: vi.fn(),
}));

describe('complete purchasing flow', () => {
  const user = {
    id: 7,
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
  };
  const product = {
    id: 5,
    name: 'Everyday Mug',
    description: 'A ceramic mug for everyday use.',
    price: 12.5,
    stockQuantity: 4,
  };
  const order = {
    id: 34,
    userId: user.id,
    status: 'PENDING',
    totalPrice: 25,
    createdAt: '2026-12-07T20:00:00',
    items: [{
      id: 100,
      productId: product.id,
      productName: product.name,
      unitPrice: 12.5,
      quantity: 2,
      subtotal: 25,
    }],
  };
  let cart;

  beforeEach(() => {
    cart = { id: 21, userId: user.id, items: [], totalPrice: 0 };
    getUsers.mockResolvedValue([]);
    createUser.mockResolvedValue(user);
    getCategories.mockResolvedValue({
      categories: [],
      totalCategories: 0,
      currentPage: 0,
      totalPages: 0,
      pageSize: 100,
    });
    getProducts.mockResolvedValue({ products: [product], totalProducts: 1 });
    getCart.mockImplementation(async () => cart);
    addCartItem.mockImplementation(async (request) => {
      expect(request).toEqual({ userId: user.id, productId: product.id, quantity: 1 });
      cart = {
        ...cart,
        items: [{
          id: 81,
          productId: product.id,
          productName: product.name,
          unitPrice: product.price,
          quantity: 1,
          subtotal: 12.5,
        }],
        totalPrice: 12.5,
      };
      return cart;
    });
    updateCartItem.mockImplementation(async (request) => {
      expect(request).toEqual({ userId: user.id, productId: product.id, quantity: 2 });
      cart = {
        ...cart,
        items: cart.items.map((item) => ({
          ...item,
          quantity: 2,
          subtotal: 25,
        })),
        totalPrice: 25,
      };
      return cart;
    });
    checkout.mockImplementation(async (userId) => {
      expect(userId).toBe(user.id);
      cart = { ...cart, items: [], totalPrice: 0 };
      return order;
    });
    getOrder.mockResolvedValue(order);
    getOrders.mockResolvedValue([order]);
  });

  it('creates a profile, browses, updates the bag, checks out, and finds the order', async () => {
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <TestProviders>
          <AppRoutes />
        </TestProviders>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('First name'), {
      target: { value: 'Ada' },
    });
    fireEvent.change(screen.getByLabelText('Last name'), {
      target: { value: 'Lovelace' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create and select profile' }));

    expect(await screen.findByText('ada@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
    expect(createUser).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@example.com',
    });

    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Main navigation' }))
        .getByRole('link', { name: 'Products' }),
    );
    expect(await screen.findByRole('heading', { name: /find your/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add Everyday Mug to cart' }));
    expect(await screen.findByRole('link', { name: 'Shopping cart, 1 items' }))
      .toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Shopping cart, 1 items' }));
    expect(await screen.findByRole('heading', { name: 'Everyday Mug' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for Everyday Mug' }));
    await waitFor(() => expect(updateCartItem).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('2 items')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('link', { name: 'Continue to checkout' }));
    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByRole('heading', { name: 'ORDER PLACED' })).toBeInTheDocument();
    expect(screen.getByText('Your order was received by the store.')).toBeInTheDocument();
    expect(checkout).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('link', { name: 'View all orders' }));
    expect(await screen.findByRole('heading', { name: 'YOUR ORDERS' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      '/orders/34',
    );
    expect(getOrders).toHaveBeenCalledWith(
      user.id,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });
});
