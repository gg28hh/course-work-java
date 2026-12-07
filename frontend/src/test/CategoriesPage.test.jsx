import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCategories } from '../api/categoryApi';
import CategoriesPage from '../pages/CategoriesPage';

vi.mock('../api/categoryApi', () => ({
  getCategories: vi.fn(),
}));

describe('categories page', () => {
  beforeEach(() => {
    getCategories.mockResolvedValue({
      categories: [
        { id: 1, name: 'Home', description: 'Useful things for home.' },
      ],
      totalCategories: 1,
      currentPage: 0,
      totalPages: 1,
      pageSize: 100,
    });
  });

  it('loads every backend category page and links with the actual category ID', async () => {
    getCategories.mockImplementation(({ page }) =>
      Promise.resolve({
        categories:
          page === 0
            ? [{ id: 3, name: 'Home', description: 'Things for living spaces.' }]
            : [{ id: 8, name: 'Stationery', description: 'Paper goods.' }],
        totalCategories: 2,
        currentPage: page,
        totalPages: 2,
        pageSize: 100,
      }),
    );

    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Stationery')).toBeInTheDocument();
    expect(screen.getByText('Things for living spaces.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse Stationery products' })).toHaveAttribute(
      'href',
      '/products?categoryId=8',
    );
    expect(getCategories).toHaveBeenNthCalledWith(
      1,
      { page: 0, size: 100, sortBy: 'name', direction: 'asc' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(getCategories).toHaveBeenNthCalledWith(
      2,
      { page: 1, size: 100, sortBy: 'name', direction: 'asc' },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('handles an empty category list and allows retry after an API error', async () => {
    getCategories
      .mockRejectedValueOnce(new Error('Categories unavailable'))
      .mockResolvedValueOnce({
        categories: [],
        totalCategories: 0,
        currentPage: 0,
        totalPages: 0,
        pageSize: 100,
      });

    render(
      <MemoryRouter>
        <CategoriesPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Categories unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No categories yet' })).toBeInTheDocument();
    });
  });
});
