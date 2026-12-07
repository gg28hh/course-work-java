import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCategories } from '../api/categoryApi';
import { ApiError } from '../api/apiClient';
import { getProducts } from '../api/productApi';
import { getUser, getUsers } from '../api/userApi';
import { addCartItem, getCart } from '../api/cartApi';
import TestProviders from './TestProviders';
import useUser from '../hooks/useUser';
import ProductsPage from '../pages/ProductsPage';

vi.mock('../api/productApi', () => ({
  getProducts: vi.fn(),
}));

vi.mock('../api/categoryApi', () => ({
  getCategories: vi.fn(),
}));

vi.mock('../api/cartApi', () => ({
  addCartItem: vi.fn(),
  getCart: vi.fn(),
}));

vi.mock('../api/userApi', () => ({
  getUser: vi.fn(),
  getUsers: vi.fn(),
}));

const mug = {
  id: 11,
  name: 'Coursework Mug',
  description: 'A ceramic mug for everyday use.',
  price: 12.5,
  stockQuantity: 4,
};

function response(products = [mug], totalProducts = products.length) {
  return { products, totalProducts };
}

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location-search">{location.search}</span>;
}

function UserProbe() {
  const { selectedUserId } = useUser();
  return <span data-testid="selected-user">{selectedUserId ?? 'none'}</span>;
}

function HistoryControls() {
  const navigate = useNavigate();
  return (
    <div>
      <button onClick={() => navigate(-1)} type="button">Browser back</button>
      <button onClick={() => navigate(1)} type="button">Browser forward</button>
    </div>
  );
}

function renderCatalogue(path = '/products', savedUserId = null) {
  if (savedUserId !== null) {
    window.localStorage.setItem('common-goods-demo-user-id', String(savedUserId));
  }

  return render(
    <MemoryRouter initialEntries={[path]}>
      <TestProviders>
        <Routes>
          <Route
            path="*"
            element={
              <>
                <UserProbe />
                <ProductsPage />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </TestProviders>
    </MemoryRouter>,
  );
}

describe('product catalogue', () => {
  beforeEach(() => {
    getProducts.mockResolvedValue(response());
    getCategories.mockResolvedValue({
      categories: [{ id: 2, name: 'Home', description: 'Useful things for home.' }],
      totalCategories: 1,
      currentPage: 0,
      totalPages: 1,
      pageSize: 100,
    });
    getUsers.mockResolvedValue([]);
    getUser.mockResolvedValue({ id: 7 });
    addCartItem.mockResolvedValue({
      id: 4,
      userId: 7,
      items: [],
      totalPrice: 0,
    });
    getCart.mockResolvedValue({ id: 4, userId: 7, items: [], totalPrice: 0 });
  });

  it('loads the initial server-side catalogue and shows actual product data', async () => {
    renderCatalogue();

    expect(await screen.findByText('Coursework Mug')).toBeInTheDocument();
    expect(getProducts).toHaveBeenCalledWith(
      { page: 0, size: 12, sortBy: 'id', direction: 'asc' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(screen.getByText('12.50')).toBeInTheDocument();
  });

  it('shows loading and empty result states', async () => {
    let resolveProducts;
    getProducts.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveProducts = resolve;
      }),
    );
    renderCatalogue();

    expect(screen.getByText('Loading the collection…')).toBeInTheDocument();
    await act(async () => resolveProducts(response([], 0)));
    expect(await screen.findByRole('heading', { name: 'Nothing matched this search' }))
      .toBeInTheDocument();
  });

  it('debounces name search and trims whitespace before requesting', async () => {
    renderCatalogue();
    await screen.findByText('Coursework Mug');

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search products' }), {
      target: { value: '  lamp  ' },
    });
    expect(getProducts).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(getProducts).toHaveBeenCalledTimes(2);
    });
    expect(getProducts).toHaveBeenLastCalledWith(
      { name: 'lamp', page: 0, size: 12, sortBy: 'id', direction: 'asc' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('restores validated filter, sort, page and page-size values from the URL', async () => {
    renderCatalogue(
      '/products?name=mug&categoryId=2&minPrice=5&maxPrice=30&inStock=false&sortBy=price&direction=desc&page=1&size=24',
    );

    await screen.findByText('Coursework Mug');
    expect(getProducts).toHaveBeenCalledWith(
      {
        name: 'mug',
        categoryId: 2,
        minPrice: 5,
        maxPrice: 30,
        inStock: false,
        page: 1,
        size: 24,
        sortBy: 'price',
        direction: 'desc',
      },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('mug');
    expect(screen.getByLabelText('Filter by category')).toHaveValue('2');
  });

  it('ignores integer URL values outside the backend range', async () => {
    renderCatalogue('/products?categoryId=2147483648&page=2147483648');

    await screen.findByText('Coursework Mug');
    expect(getProducts).toHaveBeenCalledWith(
      { page: 0, size: 12, sortBy: 'id', direction: 'asc' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('resets the page when category and stock or sorting filters change', async () => {
    getProducts.mockResolvedValue(response([mug], 60));
    renderCatalogue('/products?page=3');
    await screen.findByText('Coursework Mug');

    fireEvent.change(screen.getByLabelText('Filter by category'), {
      target: { value: '2' },
    });
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(2));
    expect(getProducts).toHaveBeenLastCalledWith(
      { categoryId: 2, page: 0, size: 12, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );

    fireEvent.change(screen.getByLabelText('Filter by availability'), {
      target: { value: 'outOfStock' },
    });
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(3));
    expect(getProducts).toHaveBeenLastCalledWith(
      { categoryId: 2, inStock: false, page: 0, size: 12, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );

    fireEvent.change(screen.getByLabelText('Sort by'), {
      target: { value: 'name:desc' },
    });
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(4));
    expect(getProducts).toHaveBeenLastCalledWith(
      {
        categoryId: 2,
        inStock: false,
        page: 0,
        size: 12,
        sortBy: 'name',
        direction: 'desc',
      },
      expect.any(Object),
    );
  });

  it('validates price ranges before requesting and applies valid inclusive bounds', async () => {
    renderCatalogue();
    await screen.findByText('Coursework Mug');

    fireEvent.change(screen.getByLabelText('Minimum'), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText('Maximum'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply price' }));
    expect(screen.getByText('Minimum price cannot be greater than maximum price.')).toBeInTheDocument();
    expect(getProducts).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Maximum'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply price' }));
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(2));
    expect(getProducts).toHaveBeenLastCalledWith(
      { minPrice: 20, maxPrice: 30, page: 0, size: 12, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );
  });

  it('rejects negative price values inline without sending a backend query', async () => {
    renderCatalogue();
    await screen.findByText('Coursework Mug');

    fireEvent.change(screen.getByLabelText('Minimum'), { target: { value: '-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply price' }));

    expect(screen.getByText('Prices must be valid non-negative numbers.'))
      .toBeInTheDocument();
    expect(getProducts).toHaveBeenCalledTimes(1);
  });

  it('uses server pagination and resets page when page size changes', async () => {
    getProducts.mockResolvedValue(response([mug], 37));
    renderCatalogue();
    await screen.findByText('Coursework Mug');

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(2));
    expect(getProducts).toHaveBeenLastCalledWith(
      { page: 1, size: 12, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    fireEvent.change(screen.getByLabelText('Per page'), {
      target: { value: '24' },
    });
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(3));
    expect(getProducts).toHaveBeenLastCalledWith(
      { page: 0, size: 24, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );
  });

  it('restores URL filters and catalogue results with browser Back and Forward', async () => {
    getProducts.mockResolvedValue(response([mug], 60));
    render(
      <MemoryRouter
        initialEntries={['/products?page=1', '/products?page=2']}
        initialIndex={1}
      >
        <TestProviders>
          <Routes>
            <Route
              path="*"
              element={
                <>
                  <HistoryControls />
                  <ProductsPage />
                  <LocationProbe />
                </>
              }
            />
          </Routes>
        </TestProviders>
      </MemoryRouter>,
    );
    await screen.findByText('Coursework Mug');
    expect(getProducts).toHaveBeenLastCalledWith(
      { page: 2, size: 12, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Browser back' }));
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(2));
    expect(getProducts).toHaveBeenLastCalledWith(
      { page: 1, size: 12, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Browser forward' }));
    await waitFor(() => expect(getProducts).toHaveBeenCalledTimes(3));
    expect(getProducts).toHaveBeenLastCalledWith(
      { page: 2, size: 12, sortBy: 'id', direction: 'asc' },
      expect.any(Object),
    );
  });

  it('adds a product tile to the selected user cart with quantity one', async () => {
    renderCatalogue('/products', 7);
    await screen.findByText('Coursework Mug');
    await waitFor(() => {
      expect(screen.getByTestId('selected-user')).toHaveTextContent('7');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add Coursework Mug to cart' }));
    await waitFor(() => {
      expect(addCartItem).toHaveBeenCalledWith(
        { userId: 7, productId: 11, quantity: 1 },
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Added to your cart.');
  });

  it('does not send URL prices that are invalid or negative', async () => {
    renderCatalogue('/products?minPrice=-1');

    expect(await screen.findByText('Prices must be valid non-negative numbers.'))
      .toBeInTheDocument();
    expect(getProducts).not.toHaveBeenCalled();
  });

  it('moves an invalid URL page to the last available server page', async () => {
    getProducts
      .mockResolvedValueOnce(response([], 13))
      .mockResolvedValueOnce(response([mug], 13));
    renderCatalogue('/products?page=99');

    expect(await screen.findByText('Coursework Mug')).toBeInTheDocument();
    expect(getProducts.mock.calls.map(([query]) => query.page)).toEqual([99, 1]);
    expect(screen.getByTestId('location-search')).toHaveTextContent('page=1');
  });

  it('does not allow a late response to replace newer search results', async () => {
    let resolveOldRequest;
    const oldProduct = { ...mug, id: 1, name: 'Stale product' };
    const newProduct = { ...mug, id: 2, name: 'Current product' };
    let oldSignal;
    getProducts
      .mockImplementationOnce((_query, options) => {
        oldSignal = options.signal;
        return new Promise((resolve) => {
          resolveOldRequest = resolve;
        });
      })
      .mockResolvedValueOnce(response([newProduct], 1));
    renderCatalogue();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search products' }), {
      target: { value: 'current' },
    });
    expect(await screen.findByText('Current product')).toBeInTheDocument();
    expect(oldSignal.aborted).toBe(true);

    await act(async () => resolveOldRequest(response([oldProduct], 1)));
    expect(screen.getByText('Current product')).toBeInTheDocument();
    expect(screen.queryByText('Stale product')).not.toBeInTheDocument();
  });

  it('shows API errors and retries the failed request', async () => {
    getProducts
      .mockRejectedValueOnce(
        new ApiError('Catalogue unavailable', { kind: 'http', status: 500 }),
      )
      .mockResolvedValueOnce(response());
    renderCatalogue();

    expect(await screen.findByRole('alert')).toHaveTextContent('Catalogue unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Coursework Mug')).toBeInTheDocument();
    expect(getProducts).toHaveBeenCalledTimes(2);
  });
});
