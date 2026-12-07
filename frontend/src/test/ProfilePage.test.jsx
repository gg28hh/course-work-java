import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { within } from '@testing-library/react';
import { ApiError } from '../api/apiClient';
import { getCart } from '../api/cartApi';
import { createUser, getUser, getUsers, updateUser } from '../api/userApi';
import ProfilePage from '../pages/ProfilePage';
import { demoUser, makeCart } from './fixtures';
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
  createUser: vi.fn(),
  getUser: vi.fn(),
  getUsers: vi.fn(),
  updateUser: vi.fn(),
}));

function renderProfile(savedUserId = null) {
  if (savedUserId !== null) {
    window.localStorage.setItem('common-goods-demo-user-id', String(savedUserId));
  }
  return render(
    <MemoryRouter>
      <TestProviders>
        <ProfilePage />
      </TestProviders>
    </MemoryRouter>,
  );
}

function fillCreateForm({
  firstName = '  Grace ',
  lastName = ' Hopper ',
  email = ' grace@example.com ',
} = {}) {
  const section = screen.getByRole('heading', { name: 'Create a profile' }).closest('section');
  fireEvent.change(within(section).getByLabelText('First name'), {
    target: { value: firstName },
  });
  fireEvent.change(within(section).getByLabelText('Last name'), {
    target: { value: lastName },
  });
  fireEvent.change(within(section).getByLabelText('Email'), {
    target: { value: email },
  });
}

describe('customer profile page', () => {
  beforeEach(() => {
    getUser.mockImplementation(async (id) => ({
      ...demoUser,
      id,
      firstName: id === 8 ? 'Grace' : demoUser.firstName,
      lastName: id === 8 ? 'Hopper' : demoUser.lastName,
      email: id === 8 ? 'grace@example.com' : demoUser.email,
    }));
    getUsers.mockResolvedValue([
      demoUser,
      {
        id: 8,
        firstName: 'Grace',
        lastName: 'Hopper',
        email: 'grace@example.com',
      },
    ]);
    getCart.mockImplementation(async (userId) => makeCart(userId));
    createUser.mockResolvedValue({
      id: 8,
      firstName: 'Grace',
      lastName: 'Hopper',
      email: 'grace@example.com',
    });
    updateUser.mockResolvedValue({
      ...demoUser,
      firstName: 'Augusta',
      lastName: 'King',
      email: 'augusta@example.com',
    });
  });

  it('creates a profile, selects the returned ID, and updates local selection data', async () => {
    renderProfile();
    fillCreateForm();

    fireEvent.click(screen.getByRole('button', { name: 'Create and select profile' }));

    expect(await screen.findByText('Your demo profile was created and selected.'))
      .toBeInTheDocument();
    expect(createUser).toHaveBeenCalledWith({
      firstName: 'Grace',
      lastName: 'Hopper',
      email: 'grace@example.com',
    });
    expect(await screen.findByText('Grace Hopper')).toBeInTheDocument();
    expect(window.localStorage.getItem('common-goods-demo-user-id')).toBe('8');
  });

  it('updates the selected profile without changing its ID', async () => {
    renderProfile(demoUser.id);
    await screen.findByRole('heading', { name: 'Edit your details' });

    const editSection = screen.getByRole('heading', { name: 'Edit your details' }).closest('section');
    fireEvent.change(within(editSection).getByLabelText('First name'), {
      target: { value: 'Augusta' },
    });
    fireEvent.change(within(editSection).getByLabelText('Last name'), {
      target: { value: 'King' },
    });
    fireEvent.change(within(editSection).getByLabelText('Email'), {
      target: { value: 'augusta@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Your profile was updated.')).toBeInTheDocument();
    expect(updateUser).toHaveBeenCalledWith(7, {
      firstName: 'Augusta',
      lastName: 'King',
      email: 'augusta@example.com',
    });
    expect(screen.getByText('Augusta King')).toBeInTheDocument();
    expect(window.localStorage.getItem('common-goods-demo-user-id')).toBe('7');
  });

  it('displays backend duplicate-email and field-specific validation errors', async () => {
    createUser.mockRejectedValueOnce(
      new ApiError('Email already exists.', { kind: 'http', status: 409 }),
    );
    renderProfile();
    fillCreateForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create and select profile' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email already exists.');

    createUser.mockRejectedValueOnce(
      new ApiError('Request validation failed.', {
        kind: 'http',
        status: 400,
        fieldErrors: { email: ['Email must be valid!'] },
      }),
    );
    fillCreateForm({ email: 'grace@example.com' });
    fireEvent.click(screen.getByRole('button', { name: 'Create and select profile' }));
    expect(await screen.findByText('Email must be valid!')).toBeInTheDocument();
  });

  it('does not let a late profile creation replace a user selected while it was pending', async () => {
    let resolveCreate;
    createUser.mockReturnValueOnce(new Promise((resolve) => {
      resolveCreate = resolve;
    }));
    renderProfile(7);
    await screen.findByRole('heading', { name: 'Edit your details' });
    fillCreateForm();
    fireEvent.click(screen.getByRole('button', { name: 'Create and select profile' }));
    await waitFor(() => expect(resolveCreate).toBeTypeOf('function'));

    fireEvent.change(screen.getByLabelText('Demo user'), {
      target: { value: '8' },
    });
    await waitFor(() => {
      expect(window.localStorage.getItem('common-goods-demo-user-id')).toBe('8');
    });
    await act(async () => {
      resolveCreate({
        id: 9,
        firstName: 'Grace',
        lastName: 'Hopper',
        email: 'grace@example.com',
      });
    });

    expect(screen.getByText('Your demo profile was created. The currently selected user was left unchanged.'))
      .toBeInTheDocument();
    expect(window.localStorage.getItem('common-goods-demo-user-id')).toBe('8');
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
  });

  it('clears the selected demonstration profile without deleting the backend user', async () => {
    renderProfile(7);
    await screen.findByRole('heading', { name: 'Edit your details' });

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));

    await waitFor(() => {
      expect(window.localStorage.getItem('common-goods-demo-user-id')).toBeNull();
    });
    expect(screen.getByText('No customer profile is selected.')).toBeInTheDocument();
    expect(updateUser).not.toHaveBeenCalled();
  });
});
