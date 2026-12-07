import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { getUser, getUsers } from '../api/userApi';
import { UserProvider } from '../context/UserProvider';
import useUser from '../hooks/useUser';

vi.mock('../api/userApi', () => ({
  getUser: vi.fn(),
  getUsers: vi.fn(),
}));

function UserProbe() {
  const { selectedUserId, selectionVersion, selectUser } = useUser();

  return (
    <div>
      <output data-testid="selection">
        {selectedUserId ?? 'none'}:{selectionVersion}
      </output>
      <button onClick={() => selectUser(7)} type="button">
        Select user 7
      </button>
      <button onClick={() => selectUser(8)} type="button">
        Select user 8
      </button>
    </div>
  );
}

describe('UserProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    getUser.mockResolvedValue({ id: 7 });
    getUsers.mockResolvedValue([{ id: 7, firstName: 'Ada', lastName: 'Lovelace' }]);
  });

  it('restores a saved ID only after confirming that the user exists', async () => {
    window.localStorage.setItem('common-goods-demo-user-id', '7');

    render(
      <UserProvider>
        <UserProbe />
      </UserProvider>,
    );

    expect(await screen.findByTestId('selection')).toHaveTextContent('7:1');
    expect(getUser).toHaveBeenCalledWith(7, expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it('clears a saved ID when the backend reports that user no longer exists', async () => {
    window.localStorage.setItem('common-goods-demo-user-id', '7');
    getUser.mockRejectedValue(
      new ApiError('User Not Found!', { kind: 'http', status: 404 }),
    );

    render(
      <UserProvider>
        <UserProbe />
      </UserProvider>,
    );

    await waitFor(() => {
      expect(window.localStorage.getItem('common-goods-demo-user-id')).toBeNull();
    });
    expect(screen.getByTestId('selection')).toHaveTextContent('none:0');
  });

  it('validates and stores a manually selected user ID', async () => {
    render(
      <UserProvider>
        <UserProbe />
      </UserProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Select user 7' }));

    expect(await screen.findByTestId('selection')).toHaveTextContent('7:1');
    expect(window.localStorage.getItem('common-goods-demo-user-id')).toBe('7');
  });

  it('does not let an older user verification overwrite a newer selection', async () => {
    let resolveSeven;
    let resolveEight;
    getUser.mockImplementation((id) => new Promise((resolve) => {
      if (id === 7) resolveSeven = resolve;
      else resolveEight = resolve;
    }));
    render(
      <UserProvider>
        <UserProbe />
      </UserProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Select user 7' }));
    await waitFor(() => expect(resolveSeven).toBeTypeOf('function'));
    fireEvent.click(screen.getByRole('button', { name: 'Select user 8' }));
    await waitFor(() => expect(resolveEight).toBeTypeOf('function'));

    await act(async () => resolveEight({ id: 8 }));
    await act(async () => resolveSeven({ id: 7 }));

    expect(screen.getByTestId('selection')).toHaveTextContent('8:2');
    expect(window.localStorage.getItem('common-goods-demo-user-id')).toBe('8');
  });
});
