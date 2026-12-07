import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createProduct,
  deleteProduct,
  getProduct,
  getProducts,
  updateProduct,
} from '../api/productApi';
import {
  createCategory,
  deleteCategory,
  getCategories,
} from '../api/categoryApi';
import { getOrder, getOrders, updateOrderStatus } from '../api/orderApi';
import { getUser, getUsers } from '../api/userApi';
import AppRoutes from '../AppRoutes';

vi.mock('../api/productApi', () => ({
  createProduct: vi.fn(),
  deleteProduct: vi.fn(),
  getProduct: vi.fn(),
  getProducts: vi.fn(),
  updateProduct: vi.fn(),
}));

vi.mock('../api/categoryApi', () => ({
  createCategory: vi.fn(),
  deleteCategory: vi.fn(),
  getCategories: vi.fn(),
}));

vi.mock('../api/orderApi', () => ({
  getOrder: vi.fn(),
  getOrders: vi.fn(),
  updateOrderStatus: vi.fn(),
}));

vi.mock('../api/userApi', () => ({
  getUser: vi.fn(),
  getUsers: vi.fn(),
}));

const product = {
  id: 3,
  name: 'Desk lamp',
  description: 'A practical light for an everyday workspace.',
  price: 42.5,
  stockQuantity: 0,
};

const categories = [
  { id: 4, name: 'Lighting', description: 'Lights for the home.' },
  { id: 9, name: 'Workspace', description: 'Items for a workspace.' },
];

const customers = [
  {
    id: 7,
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@example.com',
    createdAt: '2026-12-07T20:00:00',
  },
  {
    id: 8,
    firstName: 'Grace',
    lastName: 'Hopper',
    email: 'grace@example.com',
    createdAt: '2026-12-08T20:00:00',
  },
];

const order = {
  id: 34,
  userId: 7,
  status: 'PENDING',
  totalPrice: 42.5,
  createdAt: '2026-12-07T20:00:00',
  items: [],
};

function renderAdmin(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('administration pages', () => {
  beforeEach(() => {
    window.localStorage.clear();
    getProducts.mockResolvedValue({
      products: [product],
      totalProducts: 1,
      totalPages: 1,
    });
    getCategories.mockResolvedValue({
      categories,
      totalCategories: categories.length,
      totalPages: 1,
    });
    getUsers.mockResolvedValue(customers);
    getUser.mockImplementation(async (id) => ({
      ...customers.find((customer) => customer.id === Number(id)),
    }));
    getOrders.mockResolvedValue([order]);
    getProduct.mockResolvedValue(product);
    createProduct.mockResolvedValue({ ...product, id: 5 });
    updateProduct.mockResolvedValue(product);
    deleteProduct.mockResolvedValue(undefined);
    createCategory.mockResolvedValue({ id: 10, name: 'New category' });
    deleteCategory.mockResolvedValue(undefined);
    getOrder.mockResolvedValue(order);
    updateOrderStatus.mockImplementation(async (id, status) => ({
      ...order,
      id,
      status,
    }));
  });

  it('shows only totals returned by the product, category and user APIs', async () => {
    renderAdmin('/admin');

    const totals = screen.getByLabelText('Current store totals');
    expect(await within(totals).findAllByRole('link', { name: '1' })).toHaveLength(3);
    expect(within(totals).getAllByRole('link', { name: '2' })).toHaveLength(2);
    expect(getProducts).toHaveBeenCalledTimes(3);
    expect(getCategories).toHaveBeenCalledWith(
      { page: 0, size: 1, sortBy: 'id', direction: 'asc' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(getUsers).toHaveBeenCalledWith(
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(screen.getByText(/does not claim global order or revenue statistics/i))
      .toBeInTheDocument();
  });

  it('shows a partial failure without hiding successful overview totals', async () => {
    getUsers.mockRejectedValue(new Error('Customer service unavailable'));
    renderAdmin('/admin');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Customer service unavailable',
    );
    const totals = screen.getByLabelText('Current store totals');
    expect(within(totals).getAllByRole('link', { name: '1' })).toHaveLength(3);
    expect(within(totals).getByLabelText('Customers unavailable')).toBeInTheDocument();
  });

  it('validates a new product and submits selected category IDs with the existing contract', async () => {
    renderAdmin('/admin/products/new');

    await screen.findByRole('button', { name: 'Create product' });
    const form = screen.getByRole('button', { name: 'Create product' }).closest('form');
    fireEvent.submit(form);
    expect(await screen.findByText('Name is required.')).toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Name/i), { target: { value: 'Studio lamp' } });
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: 'A considered lamp for daily use.' },
    });
    fireEvent.change(screen.getByLabelText(/Price/i), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText(/Available stock/i), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByLabelText('Lighting'));
    fireEvent.click(screen.getByLabelText('Workspace'));
    fireEvent.click(screen.getByRole('button', { name: 'Create product' }));

    await waitFor(() => expect(createProduct).toHaveBeenCalledWith({
      name: 'Studio lamp',
      description: 'A considered lamp for daily use.',
      price: 0,
      stockQuantity: 0,
      categories: [{ id: 4 }, { id: 9 }],
    }));
  });

  it('preserves discovered category links when editing a product', async () => {
    getProducts.mockImplementation(async (query) => ({
      products: Number(query.categoryId) === 4 ? [{ id: product.id }] : [],
      totalProducts: Number(query.categoryId) === 4 ? 1 : 0,
      totalPages: 1,
    }));
    renderAdmin('/admin/products/3/edit');

    await screen.findByRole('button', { name: 'Save product' });
    expect(screen.getByLabelText('Lighting')).toBeChecked();
    expect(screen.getByLabelText('Workspace')).not.toBeChecked();
    fireEvent.click(screen.getByLabelText('Workspace'));
    fireEvent.click(screen.getByRole('button', { name: 'Save product' }));

    await waitFor(() => expect(updateProduct).toHaveBeenCalledWith(
      3,
      expect.objectContaining({
        categories: [{ id: 4 }, { id: 9 }],
      }),
    ));
  });

  it('blocks an edit when refreshed server data differs from the original snapshot', async () => {
    getProducts.mockImplementation(async (query) => ({
      products: Number(query.categoryId) === 4 ? [{ id: product.id }] : [],
      totalProducts: Number(query.categoryId) === 4 ? 1 : 0,
      totalPages: 1,
    }));
    getProduct
      .mockResolvedValueOnce(product)
      .mockResolvedValue({ ...product, stockQuantity: 5 });
    renderAdmin('/admin/products/3/edit');

    await screen.findByRole('button', { name: 'Save product' });
    fireEvent.click(screen.getByRole('button', { name: 'Save product' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This product changed on the server while you were editing',
    );
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it('requires confirmation before deleting a product', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));
    renderAdmin('/admin/products');

    await screen.findByText('Desk lamp');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Desk lamp'));
    expect(deleteProduct).not.toHaveBeenCalled();

    window.confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(deleteProduct).toHaveBeenCalledWith(3));
  });

  it('requires a category name and trims fields before creating it', async () => {
    renderAdmin('/admin/categories/new');
    const form = screen.getByRole('button', { name: 'Create category' }).closest('form');

    fireEvent.submit(form);
    expect(await screen.findByText('Name is required.')).toBeInTheDocument();
    expect(createCategory).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Name/i), {
      target: { value: '  Home office  ' },
    });
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: '  Useful items for work.  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create category' }));

    await waitFor(() => expect(createCategory).toHaveBeenCalledWith({
      name: 'Home office',
      description: 'Useful items for work.',
    }));
  });

  it('requires confirmation before deleting a category', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));
    renderAdmin('/admin/categories');

    const categoryRow = await screen.findByRole('row', { name: /Lighting/ });
    fireEvent.click(within(categoryRow).getByRole('button', { name: 'Delete' }));
    expect(window.confirm).toHaveBeenCalledWith(
      expect.stringContaining('Products associated with it may prevent deletion'),
    );
    expect(deleteCategory).not.toHaveBeenCalled();

    window.confirm.mockReturnValue(true);
    fireEvent.click(within(categoryRow).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(deleteCategory).toHaveBeenCalledWith(4));
  });

  it('loads customer orders independently and excludes records belonging to another user', async () => {
    getOrders.mockResolvedValue([
      order,
      { ...order, id: 35, userId: 8 },
    ]);
    renderAdmin('/admin/customers/7');

    expect(await screen.findByRole('heading', { name: 'Ada Lovelace' }))
      .toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      '/admin/orders/34',
    );
    expect(screen.getAllByRole('link', { name: 'View order' })).toHaveLength(1);
    expect(getOrders).toHaveBeenCalledWith(
      7,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('queries the chosen customer without changing the storefront profile', async () => {
    window.localStorage.setItem('common-goods-demo-user-id', '55');
    getOrders.mockImplementation(async (id) => [{
      ...order,
      id: 40 + Number(id),
      userId: Number(id),
    }]);
    renderAdmin('/admin/orders');

    fireEvent.change(await screen.findByLabelText('Customer'), {
      target: { value: '8' },
    });

    expect(await screen.findByRole('link', { name: 'View order' })).toHaveAttribute(
      'href',
      '/admin/orders/48',
    );
    expect(getOrders).toHaveBeenCalledWith(
      8,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(window.localStorage.getItem('common-goods-demo-user-id')).toBe('55');
  });

  it('only offers valid order transitions and confirms cancellation', async () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));
    renderAdmin('/admin/orders/34');

    expect(await screen.findByRole('button', { name: 'Confirm order' }))
      .toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel order' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    expect(updateOrderStatus).not.toHaveBeenCalled();

    window.confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    await waitFor(() => expect(updateOrderStatus).toHaveBeenCalledWith(34, 'CANCELLED'));
    expect(await screen.findByText('This is a terminal order status; no further changes are permitted.'))
      .toBeInTheDocument();
  });
});
