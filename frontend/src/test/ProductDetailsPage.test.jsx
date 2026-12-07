import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { addCartItem, getCart } from '../api/cartApi';
import { getProduct } from '../api/productApi';
import { getUser, getUsers } from '../api/userApi';
import TestProviders from './TestProviders';
import useUser from '../hooks/useUser';
import ProductDetailsPage from '../pages/ProductDetailsPage';

vi.mock('../api/cartApi', () => ({
  addCartItem: vi.fn(),
  getCart: vi.fn(),
}));

vi.mock('../api/productApi', () => ({
  getProduct: vi.fn(),
}));

vi.mock('../api/userApi', () => ({
  getUser: vi.fn(),
  getUsers: vi.fn(),
}));

const product = {
  id: 5,
  name: 'Desk lamp',
  description: 'A practical lamp for a reading corner.',
  price: 42,
  stockQuantity: 3,
};

function UserSwitch() {
  const { selectedUserId, selectUser } = useUser();
  return (
    <>
      <output data-testid="current-user">{selectedUserId ?? 'none'}</output>
      <button onClick={() => selectUser(8)} type="button">
        Switch demonstration user
      </button>
    </>
  );
}

function CurrentUser() {
  const { selectedUserId } = useUser();
  return <span data-testid="current-user">{selectedUserId ?? 'none'}</span>;
}

function renderDetails(id = '5', savedUserId = null, withUserSwitch = false) {
  if (savedUserId !== null) {
    window.localStorage.setItem('common-goods-demo-user-id', String(savedUserId));
  }

  return render(
    <MemoryRouter initialEntries={[`/products/${id}`]}>
      <TestProviders>
        {withUserSwitch ? <UserSwitch /> : <CurrentUser />}
        <Routes>
          <Route path="/products/:id" element={<ProductDetailsPage />} />
        </Routes>
      </TestProviders>
    </MemoryRouter>,
  );
}

describe('product details and add to cart', () => {
  beforeEach(() => {
    getProduct.mockResolvedValue(product);
    addCartItem.mockResolvedValue({ id: 4, items: [], totalPrice: 0 });
    getCart.mockResolvedValue({ id: 4, userId: 7, items: [], totalPrice: 0 });
    getUser.mockImplementation(async (id) => ({ id }));
    getUsers.mockResolvedValue([{ id: 7 }, { id: 8 }]);
  });

  it('loads and displays backend product details', async () => {
    renderDetails();

    expect(await screen.findByRole('heading', { name: 'Desk lamp' })).toBeInTheDocument();
    expect(screen.getByText(product.description)).toBeInTheDocument();
    expect(screen.getByText('42.00')).toBeInTheDocument();
    expect(screen.getByText('3 available now')).toBeInTheDocument();
    expect(getProduct).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('shows loading and handles missing or invalid product IDs', async () => {
    let resolveProduct;
    getProduct.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveProduct = resolve;
      }),
    );
    const { unmount } = renderDetails();
    expect(screen.getByText('Loading product details…')).toBeInTheDocument();
    await act(async () => resolveProduct(product));
    expect(await screen.findByRole('heading', { name: 'Desk lamp' })).toBeInTheDocument();
    unmount();

    const invalidId = renderDetails('not-a-number');
    expect(
      await screen.findByRole('heading', { name: 'This product could not be found' }),
    ).toBeInTheDocument();
    invalidId.unmount();

    renderDetails('2147483648');
    expect(
      await screen.findByRole('heading', { name: 'This product could not be found' }),
    ).toBeInTheDocument();
    expect(getProduct).not.toHaveBeenCalledWith(
      2_147_483_648,
      expect.any(Object),
    );
  });

  it('handles a backend product not-found response', async () => {
    getProduct.mockRejectedValue(
      new ApiError('Product Not Found!', { kind: 'http', status: 404 }),
    );
    renderDetails('999');

    expect(
      await screen.findByRole('heading', { name: 'This product could not be found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to products' })).toHaveAttribute(
      'href',
      '/products',
    );
  });

  it('disables add-to-cart for products with no available stock', async () => {
    getProduct.mockResolvedValue({ ...product, stockQuantity: 0 });
    renderDetails();

    expect(await screen.findByRole('button', { name: 'Out of stock' })).toBeDisabled();
    expect(screen.queryByLabelText('Quantity')).not.toBeInTheDocument();
    expect(addCartItem).not.toHaveBeenCalled();
  });

  it('validates a positive whole quantity within the known stock', async () => {
    renderDetails();
    expect(await screen.findByRole('heading', { name: 'Desk lamp' })).toBeInTheDocument();

    const quantity = screen.getByLabelText('Quantity');
    const addButton = screen.getByRole('button', { name: 'Add Desk lamp to cart' });
    fireEvent.change(quantity, { target: { value: '4' } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Quantity cannot exceed the currently available stock.',
    );
    expect(addButton).toBeDisabled();
    expect(addCartItem).not.toHaveBeenCalled();

    fireEvent.change(quantity, { target: { value: '2' } });
    expect(addButton).toBeEnabled();
    fireEvent.change(quantity, { target: { value: '1.5' } });
    expect(addButton).toBeDisabled();
  });

  it('requires a selected demonstration user before sending a cart request', async () => {
    renderDetails();
    await screen.findByRole('heading', { name: 'Desk lamp' });
    fireEvent.click(screen.getByRole('button', { name: 'Add Desk lamp to cart' }));

    expect(await screen.findByText(/Select a demonstration user before adding items/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Choose a user' })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(addCartItem).not.toHaveBeenCalled();
  });

  it('posts the selected user, product and quantity and confirms only after success', async () => {
    let resolveCart;
    addCartItem.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveCart = resolve;
      }),
    );
    renderDetails('5', 7);

    await screen.findByRole('heading', { name: 'Desk lamp' });
    await waitFor(() => expect(screen.getByTestId('current-user')).toHaveTextContent('7'));
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '2' } });
    const addButton = screen.getByRole('button', { name: 'Add Desk lamp to cart' });
    fireEvent.click(addButton);

    await waitFor(() => expect(addCartItem).toHaveBeenCalledTimes(1));
    expect(addCartItem).toHaveBeenCalledWith(
      { userId: 7, productId: 5, quantity: 2 },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(addButton).toBeDisabled();
    expect(addButton).toHaveTextContent('Adding');
    expect(screen.queryByText('Added to your cart.')).not.toBeInTheDocument();

    await act(async () =>
      resolveCart({
        id: 4,
        userId: 7,
        items: [{ productId: 5, quantity: 2 }],
        totalPrice: 84,
      }),
    );
    expect(await screen.findByText('Added to your cart.')).toBeInTheDocument();
  });

  it('shows a safe backend error when adding to cart is rejected', async () => {
    addCartItem.mockRejectedValue(
      new ApiError('Insufficient stock.', { kind: 'http', status: 409 }),
    );
    renderDetails('5', 7);
    await screen.findByRole('heading', { name: 'Desk lamp' });
    await waitFor(() => expect(screen.getByTestId('current-user')).toHaveTextContent('7'));
    fireEvent.click(screen.getByRole('button', { name: 'Add Desk lamp to cart' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Insufficient stock.');
  });

  it('does not show a late cart response after the selected user changes', async () => {
    let resolveCart;
    let cartSignal;
    addCartItem.mockImplementationOnce((_item, options) => {
      cartSignal = options.signal;
      return new Promise((resolve) => {
        resolveCart = resolve;
      });
    });
    renderDetails('5', 7, true);
    await screen.findByRole('heading', { name: 'Desk lamp' });
    await waitFor(() => expect(screen.getByTestId('current-user')).toHaveTextContent('7'));
    fireEvent.click(screen.getByRole('button', { name: 'Add Desk lamp to cart' }));
    await waitFor(() => expect(addCartItem).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Switch demonstration user' }));
    await waitFor(() => expect(screen.getByTestId('current-user')).toHaveTextContent('8'));
    await waitFor(() => expect(cartSignal.aborted).toBe(true));
    await act(async () => resolveCart({ id: 4, items: [] }));

    expect(screen.queryByText('Added to your cart.')).not.toBeInTheDocument();
  });
});
