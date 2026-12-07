import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCategories } from '../api/categoryApi';
import { getProducts } from '../api/productApi';
import { getUser, getUsers } from '../api/userApi';
import AppRoutes from '../AppRoutes';
import { UserProvider } from '../context/UserProvider';

vi.mock('../api/productApi', () => ({
  getProducts: vi.fn(),
}));

vi.mock('../api/userApi', () => ({
  getUser: vi.fn(),
  getUsers: vi.fn(),
}));

vi.mock('../api/categoryApi', () => ({
  getCategories: vi.fn(),
}));

function renderRoutes(path = '/') {
  window.localStorage.clear();
  return render(
    <MemoryRouter initialEntries={[path]}>
      <UserProvider>
        <AppRoutes />
      </UserProvider>
    </MemoryRouter>,
  );
}

describe('storefront routes', () => {
  beforeEach(() => {
    getProducts.mockResolvedValue({
      products: [
        {
          id: 11,
          name: 'Coursework Mug',
          description: 'A simple ceramic mug for daily use.',
          price: 12.5,
          stockQuantity: 4,
        },
      ],
      totalProducts: 1,
    });
    getCategories.mockResolvedValue({
      categories: [],
      totalCategories: 0,
      currentPage: 0,
      totalPages: 0,
      pageSize: 100,
    });
    getUsers.mockResolvedValue([]);
    getUser.mockResolvedValue({ id: 1 });
  });

  it('renders the editorial homepage and current API product data', async () => {
    renderRoutes();

    expect(
      screen.getByRole('heading', { name: /good products/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Coursework Mug')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore products/i })).toHaveAttribute(
      'href',
      '/products',
    );
  });

  it('navigates through shared navigation without reloading the document', async () => {
    renderRoutes();

    fireEvent.click(screen.getAllByRole('link', { name: 'Products' })[0]);

    expect(
      await screen.findByRole('heading', { name: /find your/i }),
    ).toBeInTheDocument();
    expect(getProducts).toHaveBeenLastCalledWith(
      { page: 0, size: 12, sortBy: 'id', direction: 'asc' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('offers the accessible mobile menu and its user/profile navigation', async () => {
    renderRoutes();

    const menuButton = screen.getByRole('button', { name: 'Open navigation menu' });
    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');

    const mobileNavigation = screen.getByRole('navigation', {
      name: 'Mobile navigation',
    });
    expect(within(mobileNavigation).getByRole('link', { name: 'Profile' })).toBeInTheDocument();
    expect(within(mobileNavigation).getByLabelText('Demo user')).toBeInTheDocument();
  });

  it('renders an intentional not-found page for unknown routes', () => {
    renderRoutes('/not-a-route');

    expect(
      screen.getByRole('heading', { name: 'This page isn’t here.' }),
    ).toBeInTheDocument();
  });
});
